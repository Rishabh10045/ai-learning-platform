import java.util.*;
import java.util.function.*;

// How Spring Boot auto-configuration decides: each candidate has conditions (class on classpath, property set,
// no user bean of that type). User beans win because auto-configurations back off with @ConditionalOnMissingBean.
public class JavaAutoConfig {
    record Candidate(String name, String beanType, List<Predicate<Env>> conditions, List<String> reasons) {}
    record Env(Set<String> classpath, Map<String, String> props, Set<String> userBeans) {}

    static Predicate<Env> onClass(String c) { return e -> e.classpath().contains(c); }
    static Predicate<Env> onProperty(String k, String v) { return e -> v.equals(e.props().getOrDefault(k, v)); } // matchIfMissing
    static Predicate<Env> onMissingBean(String t) { return e -> !e.userBeans().contains(t); }

    public static void main(String[] args) {
        List<Candidate> candidates = List.of(
            new Candidate("DataSourceAutoConfiguration", "DataSource", List.of(onClass("javax.sql.DataSource"), onMissingBean("DataSource")), List.of("@ConditionalOnClass(DataSource)", "@ConditionalOnMissingBean(DataSource)")),
            new Candidate("RedisAutoConfiguration", "RedisTemplate", List.of(onClass("RedisOperations")), List.of("@ConditionalOnClass(RedisOperations)")),
            new Candidate("JacksonAutoConfiguration", "JsonMapper", List.of(onClass("JsonMapper"), onMissingBean("JsonMapper")), List.of("@ConditionalOnClass(JsonMapper)", "@ConditionalOnMissingBean")),
            new Candidate("TaskSchedulingAutoConfiguration", "TaskScheduler", List.of(onProperty("app.scheduling.enabled", "true")), List.of("@ConditionalOnProperty(matchIfMissing=true)")));
        Env env = new Env(Set.of("javax.sql.DataSource", "JsonMapper"), Map.of("app.scheduling.enabled", "false"), Set.of("JsonMapper"));

        System.out.println("CONDITIONS EVALUATION REPORT (like --debug)");
        for (Candidate c : candidates) {
            List<String> failed = new ArrayList<>();
            for (int i = 0; i < c.conditions().size(); i++) if (!c.conditions().get(i).test(env)) failed.add(c.reasons().get(i));
            System.out.println((failed.isEmpty() ? "  matched     " : "  did not match ") + c.name() + (failed.isEmpty() ? " -> creates " + c.beanType() : " " + failed));
        }
        System.out.println("user-defined JsonMapper wins; auto-configured one backs off");
    }
}
