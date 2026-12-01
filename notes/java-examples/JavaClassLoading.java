import java.util.*;

// Class loading: loader hierarchy (bootstrap, platform, app), parent-first delegation, and lazy initialization.
public class JavaClassLoading {
    static final List<String> events = new ArrayList<>();
    static class Config {
        static { events.add("Config initialized"); }                     // runs once, on first active use
        static final String NAME = "compile-time constant";               // constants are inlined: reading this does not initialize
        static String load() { return "loaded"; }
    }
    static class Holder {                                                // initialization-on-demand holder idiom
        static { events.add("Holder initialized"); }
        static final Holder INSTANCE = new Holder();
    }

    public static void main(String[] args) throws Exception {
        System.out.println("String loader: " + String.class.getClassLoader());                 // null = bootstrap
        System.out.println("java.sql loader: " + java.sql.Connection.class.getClassLoader().getName());
        ClassLoader app = JavaClassLoading.class.getClassLoader();
        System.out.println("parent of app-side loader chain ends at platform: " + hasPlatformParent(app));

        events.add("before NAME: " + Config.NAME);
        events.add("before load()");
        events.add(Config.load());
        Class.forName(JavaClassLoading.class.getName() + "$Holder", false, app);   // load without initializing
        events.add("Holder loaded, not initialized");
        events.add("instance? " + (Holder.INSTANCE != null));
        events.forEach(System.out::println);
    }
    static boolean hasPlatformParent(ClassLoader l) {
        for (ClassLoader c = l; c != null; c = c.getParent()) if ("platform".equals(c.getName())) return true;
        return false;
    }
}
