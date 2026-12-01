import java.lang.annotation.*;
import java.lang.reflect.*;
import java.util.*;
import java.util.function.*;

// How a LangChain4j AI Service works under the hood: AiServices.builder(Assistant.class)...build() returns a JDK
// dynamic proxy for your interface. On each call the proxy reads @SystemMessage / @UserMessage, fills {{variables}}
// from @V parameters, loads chat memory for the @MemoryId, calls the ChatModel, and maps the reply to the return
// type. The annotations below are local look-alikes so this file runs with plain JDK 21 (real ones live in
// dev.langchain4j.service).
public class LlmAiServiceProxy {
    @Retention(RetentionPolicy.RUNTIME) @interface SystemMessage { String value(); }
    @Retention(RetentionPolicy.RUNTIME) @interface UserMessage { String value() default ""; }
    @Retention(RetentionPolicy.RUNTIME) @interface V { String value(); }
    @Retention(RetentionPolicy.RUNTIME) @interface MemoryId {}

    enum Sentiment { POSITIVE, NEUTRAL, NEGATIVE }

    interface SupportAgent {
        @SystemMessage("You are a booking support agent. Answer in one sentence.")
        String chat(@MemoryId String userId, @UserMessage String message);

        @UserMessage("Classify the sentiment of: {{review}}")
        Sentiment classify(@V("review") String review);
    }

    record Msg(String role, String text) { public String toString() { return role + ": " + text; } }

    // Stand-in for ChatModel.chat(messages): answers from the last user message and remembers names it was told.
    static final Function<List<Msg>, String> MODEL = msgs -> {
        String text = msgs.get(msgs.size() - 1).text(), last = text.toLowerCase();
        if (last.startsWith("classify")) return last.contains("terrible") ? "NEGATIVE" : last.contains("great") ? "POSITIVE" : "NEUTRAL";
        if (last.contains("my name")) return msgs.stream().filter(m -> m.role().equals("user") && m.text().startsWith("I am "))
                .map(m -> "Your name is " + m.text().substring(5) + ".").findFirst().orElse("I don't know your name yet.");
        return "Noted: " + text + ".";
    };

    @SuppressWarnings("unchecked")
    static <T> T build(Class<T> type, Function<List<Msg>, String> model, int maxMessages) {
        Map<Object, Deque<Msg>> memories = new HashMap<>();             // like a ChatMemoryProvider: one memory per id
        InvocationHandler handler = (proxy, method, args) -> {
            Map<String, Object> vars = new HashMap<>(); Object memoryId = null;
            Annotation[][] ann = method.getParameterAnnotations();
            for (int i = 0; i < args.length; i++) for (Annotation a : ann[i]) {
                if (a instanceof V v) vars.put(v.value(), args[i]);
                if (a instanceof MemoryId) memoryId = args[i];
            }
            UserMessage um = method.getAnnotation(UserMessage.class);
            String user = um == null ? null : um.value();
            for (int i = 0; i < args.length; i++) for (Annotation a : ann[i]) if (a instanceof UserMessage) user = String.valueOf(args[i]);   // parameter is the message
            for (var e : vars.entrySet()) user = user.replace("{{" + e.getKey() + "}}", String.valueOf(e.getValue()));
            List<Msg> prompt = new ArrayList<>();
            SystemMessage sm = method.getAnnotation(SystemMessage.class);
            if (sm != null) prompt.add(new Msg("system", sm.value()));
            Deque<Msg> memory = memoryId == null ? new ArrayDeque<>() : memories.computeIfAbsent(memoryId, k -> new ArrayDeque<>());
            prompt.addAll(memory);
            prompt.add(new Msg("user", user));
            String reply = model.apply(prompt);
            memory.add(new Msg("user", user)); memory.add(new Msg("ai", reply));
            while (memory.size() > maxMessages) memory.removeFirst();         // MessageWindowChatMemory-style eviction
            System.out.println("  -> model got " + prompt.size() + " messages: " + prompt);
            Class<?> rt = method.getReturnType();
            return rt.isEnum() ? Enum.valueOf((Class<Enum>) rt, reply.trim()) : reply;
        };
        return (T) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[] { type }, handler);
    }

    public static void main(String[] args) {
        SupportAgent agent = build(SupportAgent.class, MODEL, 4);
        System.out.println("proxy class implements SupportAgent: " + Proxy.isProxyClass(agent.getClass()));
        System.out.println("riya: " + agent.chat("riya", "I am Riya"));
        System.out.println("amit: " + agent.chat("amit", "What is my name?"));
        System.out.println("riya: " + agent.chat("riya", "What is my name?"));
        System.out.println("classify -> " + agent.classify("The app was terrible during checkout"));
        agent.chat("riya", "seat A1 please");
        System.out.println("riya after window of 4 messages: " + agent.chat("riya", "What is my name?"));
    }
}
