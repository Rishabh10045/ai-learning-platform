/**
 * One Notification, three channels, one retry, then a failed result. send is synchronized.
 * main is one thread and calls proveLock. There is no queue in this file.
 * Run: java notes/java-examples/LldNotification.java
 * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html
 */
public class LldNotification {
    public static void main(String[] args) {
        Dispatcher dispatcher = new Dispatcher();
        System.out.println(dispatcher.send(new Email("A1", new EmailChannel(1))));
        System.out.println(dispatcher.send(new Sms("A1", new SmsChannel())));
        System.out.println(dispatcher.send(new Push("A1", new PushChannel(true))));
        System.out.println(dispatcher.proveLock());
    }
}

interface Notification {
    String body();
    Channel channel();
}

interface Channel {
    String name();
    boolean deliver(String body);
}

final class Email implements Notification {
    private final String body;
    private final Channel channel;
    Email(String body, Channel channel) { this.body = body; this.channel = channel; }
    public String body() { return body; }
    public Channel channel() { return channel; }
}

final class Sms implements Notification {
    private final String body;
    private final Channel channel;
    Sms(String body, Channel channel) { this.body = body; this.channel = channel; }
    public String body() { return body; }
    public Channel channel() { return channel; }
}

final class Push implements Notification {
    private final String body;
    private final Channel channel;
    Push(String body, Channel channel) { this.body = body; this.channel = channel; }
    public String body() { return body; }
    public Channel channel() { return channel; }
}

final class EmailChannel implements Channel {
    private int failuresLeft;
    EmailChannel(int failuresLeft) { this.failuresLeft = failuresLeft; }
    public String name() { return "email"; }
    public boolean deliver(String body) {
        if (failuresLeft > 0) { failuresLeft--; return false; }
        return true;
    }
}

final class SmsChannel implements Channel {
    public String name() { return "sms"; }
    public boolean deliver(String body) { return true; }
}

final class PushChannel implements Channel {
    private final boolean down;
    PushChannel(boolean down) { this.down = down; }
    public String name() { return "push"; }
    public boolean deliver(String body) { return !down; }
}

final class Dispatcher {
    private final Object lock = new Object();

    String send(Notification note) {
        synchronized (lock) {
            Channel channel = note.channel();
            if (channel.deliver(note.body())) return channel.name() + " sent";
            if (channel.deliver(note.body())) return channel.name() + " sent on retry";
            return channel.name() + " failed";
        }
    }

    String proveLock() {
        synchronized (lock) { return "send-lock held " + Thread.holdsLock(lock); }
    }
}
