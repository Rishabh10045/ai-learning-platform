/**
 * One elevator. It finishes the current direction before reversing. Not a fleet and not thread-safe.
 * Run: java notes/java-examples/LldElevator.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
import java.util.TreeSet;

public class LldElevator {
    public static void main(String[] args) {
        Car car = new Car();
        car.request(3);
        car.request(1);
        car.request(5);
        while (car.step()) System.out.println(car.trace());
        System.out.println("idle " + car.floor());
    }
}

final class Car {
    private int floor = 1;
    private int direction = 1;
    private final TreeSet<Integer> up = new TreeSet<>();
    private final TreeSet<Integer> down = new TreeSet<>();
    private String last = "start 1";

    void request(int floor) {
        if (floor == this.floor) return;
        if (floor > this.floor) up.add(floor);
        else down.add(floor);
    }

    boolean step() {
        Integer next = direction > 0 ? up.ceiling(floor) : down.floor(floor);
        if (next == null) {
            direction = -direction;
            next = direction > 0 ? up.ceiling(floor) : down.floor(floor);
        }
        if (next == null) return false;
        if (direction > 0) up.remove(next);
        else down.remove(next);
        floor = next;
        last = "stop " + floor + " " + (direction > 0 ? "up" : "down");
        return true;
    }

    String trace() { return last; }
    int floor() { return floor; }
}
