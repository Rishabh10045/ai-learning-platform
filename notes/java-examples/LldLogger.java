/**
 * A level floor drops DEBUG. INFO and ERROR go to a memory appender and a console appender.
 * An error-only appender drops INFO. write is synchronized. main is one thread and calls proveLock.
 * Run: java notes/java-examples/LldLogger.java
 * java.lang.System.Logger: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html
 */
public class LldLogger {
    public static void main(String[] args) {
        MemoryAppender memory = new MemoryAppender();
        ErrorOnlyAppender errors = new ErrorOnlyAppender();
        Log log = new Log(Level.INFO, memory, new ConsoleAppender(), errors);
        log.write(Level.DEBUG, "hidden");
        log.write(Level.INFO, "booked");
        log.write(Level.ERROR, "down");
        System.out.println(memory.text());
        System.out.println(errors.text());
        System.out.println(log.proveLock());
    }
}

enum Level { DEBUG, INFO, ERROR }

interface Appender { void write(Level level, String line); }

final class MemoryAppender implements Appender {
    private final StringBuilder out = new StringBuilder();
    public void write(Level level, String line) {
        if (out.length() > 0) out.append('|');
        out.append("mem ").append(line);
    }
    String text() { return out.toString(); }
}

final class ConsoleAppender implements Appender {
    public void write(Level level, String line) { System.out.println("console " + line); }
}

final class ErrorOnlyAppender implements Appender {
    private final StringBuilder out = new StringBuilder();
    public void write(Level level, String line) {
        if (level != Level.ERROR) return;
        if (out.length() > 0) out.append('|');
        out.append("err ").append(line);
    }
    String text() { return out.toString(); }
}

final class Log {
    private final Level floor;
    private final Appender[] appenders;
    private final Object lock = new Object();

    Log(Level floor, Appender... appenders) {
        this.floor = floor;
        this.appenders = appenders;
    }

    void write(Level level, String message) {
        synchronized (lock) {
            if (level.ordinal() < floor.ordinal()) return;
            String line = level + " " + message;
            for (Appender appender : appenders) appender.write(level, line);
        }
    }

    String proveLock() {
        synchronized (lock) { return "log-lock held " + Thread.holdsLock(lock); }
    }
}
