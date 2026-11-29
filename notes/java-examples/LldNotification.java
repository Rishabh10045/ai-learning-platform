/**
 * Notification channels behind one interface, with one retry. The seat does not send mail.
 * Day 8 only said the seat should not know the channel. This file is that design.
 * Run: java notes/java-examples/LldNotification.java
 * Java Language Specification 21, interfaces: https://docs.oracle.com/javase/specs/jls/se21/html/jls-9.html
 */
public class LldNotification {
    public static void main(String[] args) {
        Dispatcher dispatcher = new Dispatcher();
        System.out.println(dispatcher.send(new EmailChannel(1), "A1"));
        System.out.println(dispatcher.send(new SmsChannel(), "A1"));
        System.out.println(dispatcher.send(new PushChannel(true), "A1"));
    }
}

interface Channel {
    String name();
    boolean deliver(String body);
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
    String send(Channel channel, String body) {
        if (channel.deliver(body)) return channel.name() + " sent";
        if (channel.deliver(body)) return channel.name() + " sent on retry";
        return channel.name() + " failed";
    }
}
