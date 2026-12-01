// LLM in Java (GenAI) pages, part B (P1 audit): cost and latency, LangChain4j, RAG chatbot, support assistant.
// They fill existing LLM Index rows; days and coming flags are unchanged. LangChain4j facts follow
// docs.langchain4j.dev (1.24.1, released 27 Nov 2026).
import { makePage, section, source } from './topic-pages-format-v2.js';
import { llmCode } from './topic-pages-llm-code.js';

const sai = (title, path) => source('Spring AI reference · ' + title, 'https://docs.spring.io/spring-ai/reference/' + path);
const lc4j = (title, path) => source('LangChain4j docs · ' + title, 'https://docs.langchain4j.dev/tutorials/' + path);

export const llmPagesB = {
  'llm-cost': makePage('llm-cost', {
    title: 'Cost and latency of LLM features',
    why: 'An LLM feature that works in a demo can still be cancelled because it costs lakhs a month or takes eight seconds to answer. Interviewers ask about cost and latency to see whether you can estimate before launch, explain where the time and money go, and name the levers: shorter prompts, capped answers, caching, model routing, streaming and sane retries.',
    visual: 'An LLM call is a taxi ride. There is a fixed wait for the taxi to arrive (time to first token), then a meter that ticks for every kilometre (every output token). The fare charges luggage you load (input tokens) and the distance driven (output tokens), and distance costs more. Shorter trips, less luggage, a shared ride for the fixed part of the route and a smaller car for short trips all cut the bill.',
    sections: [
      section('llm-cost-model', 'Where the money goes',
        'Hosted models bill per token, with separate prices for input and output tokens; output tokens are usually several times more expensive than input tokens. Cost per request is input tokens times the input price plus output tokens times the output price, multiplied by retries. Embedding calls, re-ranking calls and tool-calling rounds are extra requests with their own tokens.',
        'Input usually dominates in RAG and chat: system prompt, tool schemas, retrieved chunks and history are resent on every call. Output dominates in generation features such as summaries or long emails. The example (with example prices, not a real price list) shows a baseline of about 0.018 dollars per request becoming about 0.001 after trimming context, capping answers, caching the fixed prefix and routing easy questions to a small model.',
        'Estimate before launch: requests per day times tokens per request times price, per feature. Then measure real usage from response metadata. Spring AI records the gen_ai.client.token.usage metric for chat and embedding calls; LangChain4j returns TokenUsage and offers ChatModelListener for observability.'),
      section('llm-cost-latency', 'Where the time goes',
        'Latency has two parts. Time to first token (TTFT) covers network, queueing and reading the prompt; longer prompts increase it. After that, the model generates output tokens one at a time, so total time grows with answer length. A 400-token answer at 20 ms per token takes eight seconds of generation even on a quick start.',
        'Streaming does not reduce total time or cost, but users see the first words after the TTFT instead of waiting for the whole answer, which is what makes chat feel fast. Spring AI ChatClient has stream(); LangChain4j AI Services can return TokenStream. Do not stream when you need the whole answer before acting, such as structured output.',
        'Tool calls and agent steps add full round trips. A request that calls two tools is at least three model calls plus the tool time. Measure p50, p95 and p99 for the whole feature, not only for one model call, and set timeouts at each layer.'),
      section('llm-cost-levers', 'Levers that work',
        'Send less: fewer and shorter retrieved chunks, trimmed history, short system prompts and only the tools a feature needs. Generate less: ask for compact formats and set max output tokens. Reuse: provider prompt caching discounts a repeated prompt prefix on many providers, so put stable text (system prompt, tool schemas) first; an application-level cache can serve exact or near-identical questions, but must respect user permissions and never cache refusals blindly.',
        'Route: send easy or high-volume requests (classification, FAQ) to a small, cheap model and reserve the large model for hard cases, then evaluate both paths. Batch: offline jobs can use providers batch APIs where offered, trading latency for lower price. Retry wisely: bounded retries with backoff and jitter only on retryable errors; a retry storm silently multiplies the bill.',
        'Govern: put a cost per request and cost per feature dashboard next to latency, alert on sudden changes, and set provider spending limits. Every new prompt or model version is reviewed for quality, latency and cost together, because a 2% quality gain that triples cost may not be worth shipping.')
    ],
    steps: ['Estimate: requests × (input × in-price + output × out-price)', 'Measure TTFT and time per output token', 'Trim input; cap output; cache the stable prefix', 'Route easy requests to a smaller model; stream chat UIs', 'Track token usage and cost per feature; alert on spikes'],
    code: llmCode['llm-cost'],
    mistakes: [
      'Estimating cost from a demo with five short questions.',
      'Ignoring that output tokens cost more and take longer.',
      'Unbounded retries that multiply cost during an outage.',
      'Caching answers across users without checking permissions.',
      'Measuring only the model call, not the whole feature latency.'
    ],
    failures: [
      'A RAG feature sent 12 chunks per question; at launch traffic the monthly bill was four times the estimate until retrieval was capped at 3 chunks.',
      'A provider slowdown triggered three retries per request across all pods; costs spiked and latency got worse because retries queued behind the slow calls.',
      'A summary endpoint asked for "detailed" summaries; average answers grew to 900 tokens and p95 latency passed 15 seconds.'
    ],
    tradeoffs: [
      ['Large model everywhere', 'Small volume, hard tasks.', 'High-volume FAQ or classification.', 'Route easy requests to a small model.'],
      ['Streaming responses', 'Chat UIs where perceived speed matters.', 'Structured output consumed by code.', 'Blocking call with a timeout.'],
      ['Application answer cache', 'Repeated public FAQ questions.', 'Personalised or permissioned answers.', 'Provider prompt caching of the stable prefix.']
    ],
    questions: [
      ['How is an LLM call billed?', 'Per token, with separate input and output prices, usually output higher.', 'Cost is input tokens times input price plus output tokens times output price. Retries, embeddings and tool rounds add more calls.', 'Do not estimate per request without token counts.',
        ['Which usually costs more per token?', 'Output tokens. Most providers charge more per output token than per input token, so long answers cost more than long prompts.'],
        ['What extra calls does RAG add?', 'Embedding the query and sometimes re-ranking.']],
      ['What is time to first token?', 'The delay before the first output token arrives.', 'It covers network, queueing and processing the prompt, and grows with prompt length. Users feel it most in chat.', 'Do not confuse it with total response time.',
        ['How do you lower it?', 'Shorter prompts, closer regions and smaller models.'],
        ['What does streaming change?', 'Users see text after TTFT instead of at the end.']],
      ['Why are long answers slow?', 'Output is generated one token at a time.', 'Total time is roughly TTFT plus output tokens times time per token. Capping and shortening answers is the strongest latency lever.', 'Do not blame only the network.',
        ['How do you cap length?', 'Set max output tokens and ask for a compact format.'],
        ['What breaks if the cap is too low?', 'Answers are truncated; check the finish reason.']],
      ['What is prompt caching?', 'A provider discount and speed-up for a repeated prompt prefix.', 'Many providers cache a long identical prefix such as the system prompt and tool schemas. Putting stable text first and variable text last makes caching effective.', 'Do not put per-request data at the start of the prompt.',
        ['Is it the same as an answer cache?', 'No, it caches prompt processing, not answers.'],
        ['What breaks caching?', 'Changing the prefix, such as a timestamp at the top.']],
      ['How would you cut the cost of a RAG chatbot by 80%?', 'Fewer chunks, capped answers, a cached prefix and routing easy questions to a small model.', 'I measure tokens per part first, then trim retrieval and history, cap output, and order the prompt for caching. Easy questions go to a smaller model, and the golden set confirms quality held.', 'Do not cut cost without re-running evaluation.',
        ['What do you measure first?', 'Input and output tokens per request and per prompt part.'],
        ['How do you route?', 'A cheap classifier or rules pick the model per request.']],
      ['How do retries affect cost and latency?', 'Each retry is a full billed call and adds waiting.', 'Retry only retryable errors, with a small limit, backoff and jitter, inside a time budget. During an outage a circuit breaker should stop calls entirely.', 'Do not retry every error three times.',
        ['Which errors are retryable?', 'Timeouts, 429 and 5xx, not 400 validation errors.'],
        ['What stops retry storms?', 'Circuit breakers and retry budgets.']],
      ['How do you monitor LLM cost in production?', 'Token usage metrics per feature, cost per request dashboards and alerts.', 'Spring AI emits gen_ai.client.token.usage and LangChain4j exposes TokenUsage and listeners. I tag by feature and model, convert to cost, and alert on spikes.', 'Do not wait for the monthly invoice.',
        ['What tags matter?', 'Feature, model, prompt version and tenant.'],
        ['What is a good unit metric?', 'Cost per resolved conversation or per task.']],
      ['Scenario: the bill doubled overnight with the same traffic. Investigate.', 'Compare tokens per request, retries, prompt versions and model changes.', 'I check whether input or output tokens grew, whether retries spiked, and whether a prompt or model version changed. Token metrics tagged by version usually show the cause quickly.', 'Do not just raise the budget.',
        ['What change often causes it?', 'A longer system prompt or more retrieved chunks.'],
        ['How do you prevent a repeat?', 'Cost checks in the release review and alerts on cost per request.']],
      ['Scenario: users complain the assistant feels slow, p95 is 9 seconds. What do you do?', 'Stream, shorten answers and prompts, and remove unnecessary tool rounds.', 'Streaming fixes perceived latency first. Then I cap output, trim context, check for extra tool or agent steps, and consider a smaller model for simple questions.', 'Do not only add more pods.',
        ['Why would more pods not help?', 'The time is spent waiting on the model, not on our CPU.'],
        ['What do you show while waiting?', 'Streamed text or a clear progress state.']],
      ['Scenario: finance wants a cost forecast before launch. How do you build it?', 'Traffic × tokens per request × prices, per feature, validated with a pilot.', 'I estimate requests per day and measure tokens per request on realistic samples, including retries and embeddings. A small pilot confirms the numbers before the full launch.', 'Do not forecast from five demo questions.',
        ['What samples do you use?', 'Real anonymised questions in the expected languages.'],
        ['What margin do you add?', 'A buffer for growth, retries and longer conversations.']]
    ],
    revision: [
      'Cost = input × in-price + output × out-price, times retries.',
      'Latency ≈ TTFT + output tokens × time per token.',
      'Streaming improves perceived latency, not cost.',
      'Levers: fewer chunks, capped answers, cached prefix, small-model routing.',
      'Retry only retryable errors, bounded, with backoff.',
      'Track gen_ai.client.token.usage / TokenUsage per feature.'
    ],
    docs: [sai('Observability', 'observability/index.html'), sai('Chat Client API', 'api/chatclient.html'), lc4j('Response streaming', 'response-streaming')]
  }),

  'llm-langchain4j': makePage('llm-langchain4j', {
    title: 'LangChain4j: AI Services, memory, tools and RAG',
    why: 'Many Java teams use LangChain4j instead of, or next to, Spring AI, and job descriptions name it often. Interviewers want to hear how its declarative AI Services work, how memory, tools and retrieval plug in, how it integrates with Spring Boot, and how you would choose between it and Spring AI. The course itself uses Spring AI; this page covers LangChain4j so you can talk about both.',
    visual: 'An AI Service is a remote-control interface. You write the buttons as a Java interface with annotations, and LangChain4j builds the electronics behind it: it turns each button press into messages, fetches memory and documents, lets the model press tool buttons of its own, and hands you back a Java object.',
    sections: [
      section('llm-langchain4j-aiservices', 'AI Services: the declarative core',
        'LangChain4j (latest 1.24.1, released 27 November 2026) offers low-level building blocks such as ChatModel, ChatRequest, ChatResponse, ChatMessage types and EmbeddingModel, and a high-level AI Services API. With AiServices.builder(Assistant.class).chatModel(model).build() you get an implementation of your own interface; under the hood it is a dynamic proxy, which the example reproduces with plain JDK reflection.',
        'Annotations shape the prompt: @SystemMessage sets the system message, @UserMessage defines a template, and @V binds method parameters to {{variables}} in the template. The return type drives output parsing: String for text, an enum, a record or POJO for structured output (JSON schema where the provider supports it), and Result<T> to also get TokenUsage and the retrieved sources. TokenStream gives streaming.',
        'In 1.x the main model interface is ChatModel (older tutorials say ChatLanguageModel, the pre-1.0 name). Providers come as modules such as langchain4j-open-ai, langchain4j-anthropic, langchain4j-ollama and many more, so swapping models is mostly a dependency and configuration change, with the same caveat as Spring AI: behaviour still differs, so rerun evaluation.'),
      section('llm-langchain4j-memory-tools', 'Memory, tools and guardrails',
        'Chat memory is opt-in. MessageWindowChatMemory keeps the last N messages and TokenWindowChatMemory keeps the last N tokens; a SystemMessage is always retained. For multi-user apps, configure a chatMemoryProvider and mark a parameter with @MemoryId so each user or conversation gets its own memory, backed by a ChatMemoryStore for persistence. The example shows two users with separate memories and a window that eventually forgets the first fact.',
        'Tools are plain methods annotated with @Tool, with @P describing parameters, registered via .tools(...). The AI Service runs the loop: the model asks for a tool, LangChain4j executes it and sends the result back. Error handling is configurable through ToolExecutionErrorHandler and ToolArgumentsErrorHandler, for example sending the exception message to the model so it can recover, or failing the invocation. Identity should come from @ToolMemoryId or invocation parameters, not from model-chosen arguments.',
        'Guardrails run before and after the model: InputGuardrail implementations can accept, rewrite or reject user input, and OutputGuardrail implementations can accept, rewrite, fail, retry or reprompt, configured with @InputGuardrails and @OutputGuardrails or on the builder. ChatModelListener hooks (onRequest, onResponse, onError) feed logging and metrics.'),
      section('llm-langchain4j-rag-spring', 'RAG, Spring Boot and choosing a framework',
        'RAG plugs into an AI Service through contentRetriever(...) or a RetrievalAugmentor. EmbeddingStoreContentRetriever searches an EmbeddingStore (maxResults defaults to 3, minScore to 0, both configurable, with static or dynamic metadata filters). DefaultRetrievalAugmentor adds query transformation (for example CompressingQueryTransformer for follow-ups), routing across retrievers, and aggregation such as re-ranking. EmbeddingStoreIngestor with DocumentSplitters handles ingestion, and Easy RAG gives a quick start.',
        'Spring Boot starters create beans from properties (for example langchain4j.open-ai.chat-model.api-key and model-name). There are separate starters for Spring Boot 3 (langchain4j-<name>-spring-boot-starter) and Spring Boot 4 (langchain4j-<name>-spring-boot4-starter); several integration modules, including the starters and langchain4j-agentic, still carry a beta version suffix. An interface annotated with @AiService is found at startup and registered as a bean, with explicit wiring available when there are several models.',
        'Choosing: Spring AI is the Spring team project with Boot auto-configuration, the advisor chain, observability conventions and, in 2.1, the Session API; it is natural in a Spring Boot shop. LangChain4j works in any Java stack (plain Java, Quarkus, Spring, Helidon), has the very concise AI Services style and a broad integration list. Both cover chat, streaming, tools, structured output, RAG and MCP. In an interview, say you would pick one per codebase for consistency, wrap it behind your own port interface, and keep evaluation independent of the framework.')
    ],
    steps: ['Declare an interface with @SystemMessage / @UserMessage / @V', 'AiServices.builder(...) or @AiService builds a proxy', 'Proxy loads memory for the @MemoryId and retrieves content', 'ChatModel call; tool loop runs registered @Tool methods', 'Reply mapped to String, enum, POJO, Result<T> or TokenStream'],
    code: llmCode['llm-langchain4j'],
    mistakes: [
      'Following pre-1.0 tutorials that use ChatLanguageModel and old builder names.',
      'Sharing one chat memory across all users instead of a provider with @MemoryId.',
      'Trusting tool arguments for user identity.',
      'Mixing LangChain4j and Spring AI in one service without a clear boundary.',
      'Assuming beta-suffixed modules have the same stability as the core.'
    ],
    failures: [
      'A demo used a single MessageWindowChatMemory bean; in production users saw fragments of other users conversations until a chatMemoryProvider keyed by @MemoryId was added.',
      'A tool exception message containing a SQL error was sent back to the model and then quoted to the customer; a handler that maps exceptions to safe messages fixed it.',
      'An upgrade from a 0.x version broke compilation across services because tutorials and code still used removed names; the team pinned a BOM and migrated module by module.'
    ],
    tradeoffs: [
      ['LangChain4j AI Services', 'Concise declarative services in any Java stack.', 'Teams standardised on Spring AI advisors and conventions.', 'Spring AI ChatClient.'],
      ['Spring AI', 'Spring Boot apps wanting Boot auto-configuration and observability.', 'Non-Spring runtimes.', 'LangChain4j with its Quarkus or plain-Java integration.'],
      ['Agentic module', 'Experimenting with multi-agent workflows.', 'Stable long-lived APIs today (it is experimental).', 'Workflows written with AI Services and plain Java code.']
    ],
    questions: [
      ['What is an AI Service in LangChain4j?', 'An implementation of your own Java interface that LangChain4j builds to talk to the model.', 'AiServices.builder creates a proxy that turns method calls into messages and maps replies to the return type. Annotations like @SystemMessage and @UserMessage shape the prompt.', 'Do not describe it as a REST client generator.',
        ['How is the proxy created?', 'As a dynamic proxy for the interface, like the example.'],
        ['What does @V do?', 'Binds a method parameter to a {{variable}} in the template.']],
      ['What is the main model interface in LangChain4j 1.x?', 'ChatModel, which replaced the older ChatLanguageModel name.', 'ChatModel takes a ChatRequest or messages and returns a ChatResponse with the AI message and metadata. Streaming uses StreamingChatModel.', 'Do not quote pre-1.0 API names as current.',
        ['What carries token usage?', 'ChatResponse metadata and TokenUsage.'],
        ['What does the latest release number look like?', '1.24.1, released 27 November 2026.']],
      ['How does LangChain4j handle chat memory for many users?', 'A chatMemoryProvider plus an @MemoryId parameter gives one memory per user or conversation.', 'MessageWindowChatMemory or TokenWindowChatMemory bound the size, and a ChatMemoryStore persists messages. The system message is always retained.', 'Do not use one shared memory bean.',
        ['Which memory bounds tokens instead of messages?', 'TokenWindowChatMemory. It evicts old messages to stay under a token budget instead of a fixed message count.'],
        ['Where is memory persisted?', 'In a ChatMemoryStore implementation you provide.']],
      ['How do you return structured data from an AI Service?', 'Declare an enum, record or POJO as the return type.', 'LangChain4j instructs the model to produce matching JSON, using the provider JSON schema support where available, and parses it. Result<T> adds token usage and sources.', 'Do not parse JSON strings by hand.',
        ['What does Result<T> give besides content?', 'TokenUsage and the retrieved sources.'],
        ['What if parsing fails?', 'Validate and retry, or use an output guardrail to reprompt.']],
      ['How do tools work in LangChain4j, and how are errors handled?', '@Tool methods are registered and executed by the AI Service loop; error handlers decide what the model sees.', 'The model requests a tool, LangChain4j runs it and sends the result back until a final answer. ToolExecutionErrorHandler can send the exception message to the model or fail the invocation.', 'Do not leak raw exception text to users.',
        ['How do you describe parameters?', 'With @P on each parameter.'],
        ['How do you pass the user identity?', 'Through @ToolMemoryId or invocation parameters.']],
      ['How does RAG plug into an AI Service?', 'Through contentRetriever or a RetrievalAugmentor.', 'EmbeddingStoreContentRetriever searches an EmbeddingStore with maxResults and minScore. DefaultRetrievalAugmentor adds query transformers, routing and aggregators such as re-ranking.', 'Do not keep the default minScore of 0 blindly.',
        ['What are the retriever defaults?', 'maxResults 3 and minScore 0.'],
        ['Which transformer helps follow-up questions?', 'CompressingQueryTransformer. It uses the chat history to rewrite a follow-up such as \'and its price?\' into a standalone question before retrieval.']],
      ['How would you choose between LangChain4j and Spring AI?', 'Spring AI for Spring Boot conventions; LangChain4j for any Java stack and AI Services style.', 'Both cover chat, tools, structured output, RAG and MCP. I pick one per codebase, hide it behind a port interface, and keep evaluation framework-independent.', 'Do not claim one is strictly better.',
        ['Why a port interface?', 'So the framework can change without touching business code.'],
        ['What is the Spring Boot 4 starter naming?', 'langchain4j-<name>-spring-boot4-starter. For example, the OpenAI one is langchain4j-open-ai-spring-boot4-starter.']],
      ['Scenario: users see parts of other users chats. What is wrong?', 'A shared chat memory; use a chatMemoryProvider with @MemoryId.', 'Every call writes into the same memory, so history leaks across users. I key memory by conversation id, persist it per user, and add a test with two parallel users.', 'Do not fix it by clearing memory on every call.',
        ['What id do you use?', 'A server-side conversation or session id.'],
        ['How do you test it?', 'Two simulated users asking about their own data.']],
      ['Scenario: your Spring Boot 4 service needs LangChain4j with OpenAI. What do you add?', 'The Spring Boot 4 starter for OpenAI, properties, and an @AiService interface.', 'Add langchain4j-open-ai-spring-boot4-starter and set the API key and model name properties. An interface annotated with @AiService becomes a bean you can inject.', 'Do not hard-code API keys.',
        ['Which property holds the key?', 'langchain4j.open-ai.chat-model.api-key, from an environment secret.'],
        ['How do you wire two models?', 'Explicit wiring mode with bean names per service.']],
      ['Scenario: the team wants to try the agentic module for a production booking flow. Advise.', 'It is experimental; start with an AI Services workflow in code, and trial the module off the critical path.', 'The docs mark langchain4j-agentic as experimental and subject to change. I would build the booking flow as explicit steps with tools and confirmation, and evaluate the module in a lower-risk internal tool.', 'Do not put experimental APIs on a revenue path without a fallback.',
        ['What would you measure in the trial?', 'Success rate, steps, cost and wrong actions.'],
        ['How do you limit upgrade risk?', 'Pin versions with the BOM and wrap it behind your own interface.']]
    ],
    revision: [
      'AI Services: interface + @SystemMessage/@UserMessage/@V → proxy.',
      'ChatModel (1.x) replaced ChatLanguageModel; latest 1.24.1.',
      'Memory: chatMemoryProvider + @MemoryId; window by messages or tokens.',
      'Tools: @Tool + @P; error handlers decide what the model sees.',
      'RAG: contentRetriever / RetrievalAugmentor; maxResults 3, minScore 0 by default.',
      'Spring Boot: @AiService; boot4-starter for Boot 4; agentic module experimental.'
    ],
    docs: [lc4j('AI Services', 'ai-services'), lc4j('Tools', 'tools'), lc4j('RAG', 'rag'), lc4j('Spring Boot integration', 'spring-boot-integration')]
  }),

  'llm-rag-chatbot': makePage('llm-rag-chatbot', {
    title: 'Designing a RAG chatbot',
    why: 'A RAG chatbot is the most common GenAI system design question for Java backend roles: "design a help chatbot over our documents". Interviewers look for more than retrieve-then-generate: follow-up handling, per-user access filters, citations and refusals, conversation storage, streaming, feedback, evaluation and a clean handoff to humans.',
    visual: 'A RAG chatbot is a help-desk librarian with a notepad. For each question they first rewrite it so it makes sense on its own ("and for IMAX?" becomes "Can I cancel an IMAX ticket for a refund?"), fetch only the books this customer may read, answer with page numbers, and say "I don\'t know, let me get a colleague" when the books do not cover it.',
    sections: [
      section('llm-rag-chatbot-turn', 'Anatomy of one turn',
        'Each turn runs a fixed pipeline. Load the conversation for the session id. Rewrite the user message into a standalone question using recent turns, because "and for IMAX?" or "what about fees?" mean nothing to a vector search on their own. Retrieve top-k passages above a score threshold with metadata filters built on the server (tenant, language, audience). Build the prompt with rules, the passages with ids, recent history and the question. Generate, stream to the user, and store the turn with the retrieved ids.',
        'The rewrite step is usually a small, cheap model call or a rule; LangChain4j has CompressingQueryTransformer for it and Spring AI has a CompressionQueryTransformer in its modular RAG API. Log the rewritten question: when an answer is wrong, it often turns out the rewrite was wrong, not the retrieval.',
        'The example runs five turns: the IMAX follow-up is rewritten and retrieves the IMAX policy, a partner-only document is never visible to a customer, and questions with no supporting passage get an honest "I don\'t know" with an offer to connect a human.'),
      section('llm-rag-chatbot-quality', 'Grounding, citations and refusals',
        'Instruct the model to answer only from the passages, cite passage ids, and refuse when they do not contain the answer. Show citations in the UI as links to the source article so users and support agents can verify. Spring AI RetrievalAugmentationAdvisor refuses by default when retrieval finds nothing (allowEmptyContext is false), and the same rule can be written into any prompt.',
        'Prices, refund amounts, booking status and anything per-user come from services through tools, not from documents and never from the model memory. RAG answers "what is the policy"; tools answer "what happened to my booking". Mixing them is the most common source of confident wrong answers.',
        'Ambiguity deserves a clarifying question ("Which booking do you mean?") rather than a guess. A chatbot that asks one good question beats one that confidently answers the wrong one.'),
      section('llm-rag-chatbot-ops', 'Memory, feedback and evaluation',
        'Store conversations server-side keyed by a session id that belongs to the user, with retention rules and masking of personal data. Keep recent turns in the prompt and summarise or drop older ones; Spring AI 2.1 provides the Session API with compaction (ChatMemory is deprecated for removal in 3.0), and LangChain4j uses ChatMemory with a chatMemoryProvider.',
        'Collect thumbs up and down with the retrieved ids and prompt version, and review downvotes weekly. Measure retrieval (did the right passage appear in the top k) separately from generation (was the answer faithful to the passages), on a golden set that includes follow-ups, unanswerable and adversarial questions. Re-run it on every change to chunking, embeddings, prompts or models.',
        'Operate it like any service: timeouts and a fallback when the model is down, a circuit breaker, rate limits per user, token and cost metrics per feature, and an always-visible "talk to a human" path with the conversation attached. Re-index documents when they change, and record which index version answered each question.')
    ],
    steps: ['Load session history for the user', 'Rewrite the follow-up into a standalone question', 'Retrieve top-k above a threshold with server-side filters', 'Answer from passages with citations, or refuse and offer a human', 'Store the turn, retrieved ids and feedback'],
    code: llmCode['llm-rag-chatbot'],
    mistakes: [
      'Embedding raw follow-up questions without rewriting them.',
      'Building access filters from user-supplied fields.',
      'Answering per-user facts from documents instead of services.',
      'No refusal rule, so the bot fills gaps with plausible text.',
      'Evaluating only the final answer, not retrieval.'
    ],
    failures: [
      'Follow-ups like "and for 3D?" retrieved random passages because only the raw message was embedded; adding a rewrite step raised hit@3 on the follow-up set from 41% to 88%.',
      'A partner payout document was indexed without an audience tag and a customer chatbot quoted it.',
      'The bot answered "your refund was processed" from a generic policy article while the booking service showed the refund had failed.'
    ],
    tradeoffs: [
      ['Query rewriting with a model', 'Multi-turn chats with many follow-ups.', 'Single-question search boxes.', 'Rules for common follow-up patterns.'],
      ['Streaming answers', 'Chat UIs with longer answers.', 'Answers that must be validated before showing.', 'Show a typing state and validate first.'],
      ['Summarised history', 'Long sessions at bounded cost.', 'Short sessions where recent turns suffice.', 'A small message window.']
    ],
    questions: [
      ['What does a RAG chatbot add on top of plain RAG?', 'Conversation: history, follow-up rewriting and session storage.', 'Each turn needs the earlier context to understand follow-ups. The bot rewrites questions, keeps recent turns, and stores every turn with what was retrieved.', 'Do not treat each message as independent.',
        ['Where is history stored?', 'Server-side, keyed by a session id owned by the user.'],
        ['What else is stored per turn?', 'Retrieved ids, prompt version and feedback.']],
      ['Why rewrite follow-up questions?', 'Follow-ups depend on earlier turns and retrieve poorly on their own.', '"And for IMAX?" has almost no searchable meaning. A rewrite turns it into a standalone question that retrieval can match.', 'Do not embed the raw follow-up only.',
        ['What does LangChain4j offer for this?', 'CompressingQueryTransformer. It rewrites the follow-up into a full question from the chat history, so retrieval finds the right chunks.'],
        ['What does Spring AI offer?', 'CompressionQueryTransformer in the modular RAG API.']],
      ['How does the chatbot avoid making things up?', 'Answer only from retrieved passages, cite them, and refuse when unsupported.', 'Rules and a score threshold keep weak passages out. When nothing supports an answer, the bot says it does not know and offers a human.', 'Do not let the bot answer from general knowledge.',
        ['What is Spring AI default when nothing is retrieved?', 'RetrievalAugmentationAdvisor refuses, allowEmptyContext is false.'],
        ['How do users verify answers?', 'Citations linking to the source articles.']],
      ['Where should booking status or refund amounts come from?', 'From services through tools, not from documents.', 'Documents describe policy; services hold per-user facts. The bot calls a read tool with server-side identity for anything personal.', 'Do not answer personal facts from policy text.',
        ['How is identity passed to the tool?', 'From the server session, through ToolContext or invocation parameters.'],
        ['What if the service is down?', 'Say so and offer a human, do not guess.']],
      ['How do you secure retrieval in a multi-tenant chatbot?', 'Server-side metadata filters on tenant and audience for every query.', 'Each chunk carries tenant and audience metadata at ingestion. The filter is built from the authenticated session, so the model never sees documents the user may not read.', 'Do not filter after generation.',
        ['Who builds the filter?', 'The server, from the authenticated user.'],
        ['What do you test?', 'That a customer query never retrieves partner documents.']],
      ['How do you manage conversation memory cost?', 'Keep recent turns, summarise older ones, and cap tokens.', 'A window or compaction keeps prompts bounded. Spring AI 2.1 Session API compacts on turn boundaries, and LangChain4j uses token or message windows.', 'Do not resend the whole history forever.',
        ['What happened to ChatMemory in Spring AI 2.1?', 'Deprecated for removal in 3.0, replaced by the Session API.'],
        ['Why compact on turn boundaries?', 'So a tool call is never separated from its result.']],
      ['How do you evaluate a RAG chatbot?', 'Separate retrieval and answer metrics on a golden set with follow-ups and unanswerables.', 'Retrieval is measured by whether the right passage is in the top k. Answers are checked for faithfulness, citations and correct refusals, and the set runs on every change.', 'Do not rely only on thumbs-up rate.',
        ['What retrieval metric is simple to start with?', 'Hit rate at k.'],
        ['Why include follow-ups in the set?', 'They test the rewrite step.']],
      ['Scenario: follow-up questions get irrelevant answers. Debug it.', 'Log rewritten questions and retrieved ids; fix the rewrite step.', 'I compare the rewritten question with the intent and check whether the right passage was retrieved. Usually the raw follow-up was embedded or the rewrite lost the topic.', 'Do not tune the answer prompt first.',
        ['What do you add to the golden set?', 'The failing follow-ups with expected passages.'],
        ['How do you measure the fix?', 'Hit rate on follow-up questions before and after.']],
      ['Scenario: the bot told a customer their refund was done, but it had failed. What went wrong and how do you fix it?', 'Personal status came from policy text; use a booking-status tool.', 'The model generalised from a policy passage. I add a read-only booking tool keyed by the session user and a rule that personal status must come from that tool or be refused.', 'Do not let the model infer personal status.',
        ['How do you test this?', 'Golden cases where policy and actual status differ.'],
        ['What does the user see if the tool fails?', 'An honest message and a handoff.']],
      ['Scenario: design the chatbot for 1 lakh daily users across Hindi and English.', 'Multilingual embeddings, language metadata, streaming, caching and cost controls.', 'I index documents in both languages with language tags, use a multilingual embedding model, and route simple FAQs to a smaller model. Streaming, rate limits, token metrics and a human handoff complete the design.', 'Do not translate every document at query time.',
        ['How do you handle Hinglish questions?', 'A multilingual embedding model and test cases in Hinglish.'],
        ['What controls cost at this scale?', 'Fewer chunks, capped answers, prefix caching and small-model routing.']]
    ],
    revision: [
      'Turn: load history → rewrite → retrieve with filters → answer with citations or refuse → store.',
      'Rewrite follow-ups (CompressingQueryTransformer / CompressionQueryTransformer).',
      'Policy from documents; personal facts from tools with server-side identity.',
      'Filters built on the server from the session; never after generation.',
      'Memory: window or compaction; Spring AI 2.1 Session API.',
      'Evaluate retrieval and answers separately; include follow-ups.'
    ],
    docs: [sai('Retrieval Augmented Generation', 'api/retrieval-augmented-generation.html'), sai('Session', 'api/session.html'), lc4j('RAG', 'rag')]
  }),

  'llm-support': makePage('llm-support', {
    title: 'Designing a support assistant',
    why: 'A support assistant combines everything: RAG for answers, tools for actions, routing, human handoff, safety and operations. Interviewers use it as a system design question to see whether you keep money-moving actions safe, keep the core product working when the model fails, and measure success with business metrics rather than demo impressions.',
    visual: 'The assistant is the front desk of a cinema. The receptionist answers common questions from the handbook, does simple jobs at the counter after checking your ticket and asking you to confirm, and calls the manager for anything unusual or heated. If the receptionist is out sick, a sign with the top answers and a "ring for help" bell takes over, and ticket sales keep running at their own counter.',
    sections: [
      section('llm-support-routing', 'Three paths: answer, act, hand off',
        'Every message is routed to one of three paths. Answer: questions about policy and how-to, served by RAG with citations. Act: requests that change something (cancel a booking, change a seat, resend a ticket), served by tools that call normal services with the user identity from the session. Hand off: complaints, legal threats, double charges, low confidence or repeated failure, sent to a human with the conversation and context attached.',
        'Routing can be a small classification call with a fixed enum and low temperature, rules for obvious cases, or both. Include an UNKNOWN or HUMAN route so the assistant does not force every message into an automated path. Measure routing accuracy on labelled messages like any classifier.',
        'Writes always need confirmation. The assistant states exactly what will happen ("Cancel BK-7781, refund 600 to your card, fees not refunded") using numbers from the booking service, waits for an explicit yes, and calls the tool with an idempotency key. Spring AI 2.1 tool confirmation and LangChain4j tool error handling and guardrails are the framework hooks; the rule itself belongs in your design.'),
      section('llm-support-resilience', 'When the model fails',
        'Treat the model as an optional dependency. Calls get timeouts, bounded retries and a circuit breaker; when the breaker opens, the assistant falls back to keyword routing, canned answers for the top questions and a quick handoff, as the example shows after three model failures. Day 54 keeps booking on its own path while the model adapter is down; the same rule applies here: buying and cancelling tickets must never depend on the chatbot.',
        'Guard both sides. Input: mask card numbers and phone numbers, screen for injection, and cap message length. Output: check that numbers and policies appear in the retrieved context or tool results, block secrets and internal ids, and replace blocked replies with a safe refusal and handoff. Guardrail refusals should be logged for review, not silently dropped.',
        'Rate limit per user and per tenant, cap tokens per conversation, and alert on cost per resolved chat. Abuse (scripted prompts, attempts to extract free tickets) shows up in these metrics first.'),
      section('llm-support-metrics', 'Measuring and improving',
        'Business metrics decide success: containment rate (resolved without a human), correct-handoff rate, wrong-action rate on tools, customer satisfaction after the chat, time to resolution and cost per resolved conversation. A high containment rate with a rising complaint rate means the bot is blocking people from humans.',
        'Quality metrics support them: routing accuracy, retrieval hit rate, answer faithfulness, refusal correctness and tool success. Keep a golden set from real anonymised conversations, including angry customers, Hinglish messages, injection attempts and service outages, and run it on every prompt, model or index change.',
        'Close the loop with humans. Agents who receive handoffs tag the reason; weekly reviews turn common reasons into new articles, new tools or routing fixes. Roll out changes behind feature flags to a small percentage first, compare metrics, then expand.')
    ],
    steps: ['Mask PII and classify the message: answer, act or hand off', 'Answer: RAG with citations or refuse', 'Act: tool with session identity, confirmation and idempotency key', 'Model down: breaker opens, keyword routing and canned answers', 'Log metrics: containment, handoff, wrong actions, cost'],
    code: llmCode['llm-support'],
    mistakes: [
      'Letting the model execute writes without confirmation.',
      'Making the core booking flow depend on the assistant.',
      'No human handoff, or one hidden behind many turns.',
      'Measuring only containment rate.',
      'Routing every message into automation with no UNKNOWN path.'
    ],
    failures: [
      'During a model provider outage the support widget hung for 30 seconds per message and blocked the booking page it was embedded in; timeouts, a breaker and a separate booking path fixed it.',
      'A cancel tool ran on "maybe cancel it?" because there was no explicit confirmation step, and customers lost seats they wanted.',
      'Containment rose to 85% but complaints doubled, because the bot kept answering angry double-charge messages with FAQ text instead of handing off.'
    ],
    tradeoffs: [
      ['Model-based routing', 'Varied natural language with many intents.', 'Very few intents that rules handle well.', 'Keyword rules with a human fallback.'],
      ['Automated actions', 'Simple, reversible, well-defined requests.', 'Disputes, payments failures, legal issues.', 'Prepare the action for a human agent to approve.'],
      ['Aggressive containment target', 'Clear FAQ-heavy traffic.', 'Complaints and emotional conversations.', 'Optimise for correct handoff and satisfaction.']
    ],
    questions: [
      ['What are the main paths in a support assistant?', 'Answer from documents, act through tools, or hand off to a human.', 'A router sends each message to one path. Answers use RAG with citations, actions use permission-checked tools with confirmation, and difficult cases go to people.', 'Do not force every message into automation.',
        ['How is routing done?', 'A small classification call with an enum, plus rules.'],
        ['Why have an UNKNOWN route?', 'So unsure cases go to a human instead of a wrong path.']],
      ['When should the assistant hand off to a human?', 'Complaints, disputes, low confidence, repeated failure or when the user asks.', 'Emotional or financial issues need judgment and accountability. The handoff carries the conversation and context so the customer does not repeat themselves.', 'Do not hide the human option.',
        ['What travels with the handoff?', 'Transcript, booking ids, retrieved ids and the reason.'],
        ['What metric watches this?', 'Correct-handoff rate and satisfaction after handoff.']],
      ['How do you make actions like cancellation safe?', 'Confirmation with exact details from the service, server-side identity and idempotency.', 'The assistant shows what will happen using numbers from the booking service and waits for an explicit yes. The tool checks ownership and uses an idempotency key so retries cannot double-cancel.', 'Do not act on vague phrases.',
        ['Where do refund numbers come from?', 'The booking service, never the model.'],
        ['What does Spring AI 2.1 offer here?', 'Tools marked requiresConfirmation pause the loop for a decision.']],
      ['What happens when the model provider is down?', 'Timeouts and a breaker switch to keyword routing, canned answers and handoff.', 'The assistant degrades instead of hanging. Core flows such as booking run on their own path and never depend on the model.', 'Do not let the widget block the page.',
        ['Which pattern decides when to stop calling?', 'A circuit breaker on model failures.'],
        ['What still works without the model?', 'Booking, top FAQ answers and human handoff.']],
      ['How do you protect personal data in a support assistant?', 'Mask PII before the model and before logging, with restricted audit logs.', 'Card and phone numbers are masked at input, logs store redacted text, and audit records go to a restricted store with retention rules. Tools get identity from the session, not from text.', 'Do not log raw chats at INFO.',
        ['Where does masking run?', 'Before retrieval, the model call and logging.'],
        ['How long are logs kept?', 'As policy and law require, then deleted.']],
      ['Which metrics show the assistant is working?', 'Containment, correct handoff, wrong-action rate, satisfaction and cost per resolved chat.', 'Containment alone can hide a bot that blocks customers. Pairing it with satisfaction, complaint rate and wrong actions shows real quality.', 'Do not report containment alone.',
        ['What is wrong-action rate?', 'Share of tool actions that were incorrect or unwanted.'],
        ['What quality metrics sit underneath?', 'Routing accuracy, retrieval hit rate and faithfulness.']],
      ['How do you roll out changes to the assistant safely?', 'Golden set first, then a feature-flagged percentage rollout with metric comparison.', 'Every prompt, model or index change runs the golden set. Then a small share of traffic gets the change while dashboards compare containment, satisfaction and wrong actions.', 'Do not switch everyone at once.',
        ['What goes in the golden set?', 'Real anonymised chats, Hinglish, angry customers, injections and outages.'],
        ['When do you roll back?', 'When wrong actions or complaints rise above the baseline.']],
      ['Scenario: during an outage the chat widget froze the booking page. Redesign.', 'Isolate the widget, add timeouts and a breaker, and keep booking independent.', 'The widget loads asynchronously and never blocks the page. Model calls have short timeouts and a breaker, and the fallback offers top answers and a human.', 'Do not share thread pools between booking and the assistant.',
        ['Why separate thread pools?', 'So slow model calls cannot starve booking requests.'],
        ['How do you test it?', 'Inject model timeouts in staging and check booking latency.']],
      ['Scenario: containment is 85% but complaints doubled. What do you do?', 'Review handoff reasons and make handoff easier for complaints and disputes.', 'The bot is likely deflecting cases that need a person. I route complaint and double-charge intents straight to humans and track satisfaction with containment.', 'Do not celebrate containment alone.',
        ['How do you find the bad cases?', 'Join chats with complaints and read the transcripts.'],
        ['What do you change in metrics?', 'Add correct-handoff and satisfaction to the goal.']],
      ['Scenario: a customer writes "maybe cancel it, not sure". What should happen?', 'Ask a clarifying question and require an explicit confirmation before any cancel.', 'The assistant explains what cancelling would do, with the refund amount, and asks for a clear yes. Without it nothing changes.', 'Do not treat "maybe" as consent.',
        ['What is shown before confirming?', 'Booking id, refund amount and fees from the service.'],
        ['What if they confirm twice?', 'The idempotency key makes the second call a no-op.']]
    ],
    revision: [
      'Route every message: answer (RAG), act (tools), hand off (human).',
      'Writes: exact details from services, explicit yes, idempotency key.',
      'Model optional: timeouts, breaker, keyword fallback; booking on its own path.',
      'Mask PII in and out; check numbers against context; log refusals.',
      'Metrics: containment + correct handoff + wrong actions + satisfaction + cost.',
      'Golden set, feature flags, weekly handoff review.'
    ],
    docs: [sai('Tool calling', 'api/tools.html'), sai('Advisors API', 'api/advisors.html'), lc4j('Guardrails', 'guardrails')]
  })
};
