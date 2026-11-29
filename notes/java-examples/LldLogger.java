/**
 * Logger: level gate, then a chain of appenders. DEBUG is dropped before any appender runs.
 * Not thread-safe. Two threads can interleave lines. A real logger locks the append or uses a queue.
 * Run: java notes/java-examples/LldLogger.java
 * java.lang.System.Logger is the JDK cousin, not this class: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.Logger.html
 */
public class LldLogger {
    public static void main(String[] args) {
        MemoryAppender memory = new MemoryAppender(new ConsoleAppender(null));
        Log log = new Log(Level.INFO, memory);
        log.write(Level.DEBUG, "hidden");
        log.write(Level.INFO, "booked");
        log.write(Level.ERROR, "down");
        System.out.println(memory.text());
    }
}

enum Level { DEBUG, INFO, ERROR }

abstract class Appender {
    private final Appender next;
    Appender(Appender next) { this.next = next; }
    final void append(String line) {
        write(line);
        if (next != null) next.append(line);
    }
    abstract void write(String line);
}

final class MemoryAppender extends Appender {
    private final StringBuilder out = new StringBuilder();
    MemoryAppender(Appender next) { super(next); }
    void write(String line) {
        if (out.length() > 0) out.append('|');
        out.append("mem ").append(line);
    }
    String text() { return out.toString(); }
}

final class ConsoleAppender extends Appender {
    ConsoleAppender(Appender next) { super(next); }
    void write(String line) { System.out.println("console " + line); }
}

final class Log {
    private final Level floor;
    private final Appender appender;
    Log(Level floor, Appender appender) { this.floor = floor; this.appender = appender; }
    void write(Level level, String message) {
        if (level.ordinal() < floor.ordinal()) return;
        appender.append(level + " " + message);
    }
}
