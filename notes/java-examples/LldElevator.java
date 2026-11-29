/**
 * Two cars, a nearest-car dispatcher, real pending stops, and a door that opens only on arrival.
 * Direction is up or down while stops remain ahead. The door is CLOSED or OPEN, not a free string.
 * dispatch and step share one lock. main is one thread and also calls proveLock.
 * Run: java notes/java-examples/LldElevator.java
 * java.util.TreeSet: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html
 */
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

public class LldElevator {
    public static void main(String[] args) {
        Car a = new Car("A", 1);
        Car b = new Car("B", 10);
        Dispatcher dispatcher = new Dispatcher(a, b);
        System.out.println(dispatcher.hall(4, "up"));
        System.out.println(dispatcher.hall(9, "up"));
        System.out.println(dispatcher.inside(a, 6));
        System.out.println(dispatcher.hall(8, "down"));
        String line;
        while ((line = dispatcher.stepAll()) != null) System.out.println(line);
        System.out.println("idle A " + a.floor() + " door " + a.door());
        System.out.println("idle B " + b.floor() + " door " + b.door());
        System.out.println(dispatcher.proveLock());
    }
}

enum Door { CLOSED, OPEN }

final class Car {
    private final String name;
    private int floor;
    private int direction;
    private Door door = Door.CLOSED;
    private final TreeSet<Integer> stops = new TreeSet<>();

    Car(String name, int floor) { this.name = name; this.floor = floor; }
    String name() { return name; }
    int floor() { return floor; }
    String door() { return door == Door.OPEN ? "open" : "closed"; }
    boolean idle() { return direction == 0 && stops.isEmpty() && door == Door.CLOSED; }

    boolean canTake(int target, String dir) {
        if (idle()) return true;
        if ("up".equals(dir) && direction > 0 && target >= floor) return true;
        if ("down".equals(dir) && direction < 0 && target <= floor) return true;
        return false;
    }

    void addStop(int target) {
        if (target == floor && door == Door.CLOSED && stops.isEmpty()) return;
        stops.add(target);
        if (direction == 0 && target != floor) direction = target > floor ? 1 : -1;
    }

    String step() {
        if (door == Door.OPEN) {
            door = Door.CLOSED;
            return name + " door-close";
        }
        if (stops.isEmpty()) { direction = 0; return null; }
        Integer next = direction >= 0 ? stops.ceiling(floor + 1) : stops.floor(floor - 1);
        if (next == null) {
            direction = direction >= 0 ? -1 : 1;
            next = direction >= 0 ? stops.ceiling(floor + 1) : stops.floor(floor - 1);
        }
        if (next == null) { direction = 0; return null; }
        String way = next > floor ? "up" : "down";
        direction = next > floor ? 1 : -1;
        floor = next;
        stops.remove(next);
        door = Door.OPEN;
        if (stops.isEmpty()) direction = 0;
        return name + " stop " + floor + " " + way + " door-open";
    }
}

final class Dispatcher {
    private final List<Car> cars = new ArrayList<>();
    private final Object lock = new Object();

    Dispatcher(Car... cars) { for (Car car : cars) this.cars.add(car); }

    String hall(int floor, String dir) {
        synchronized (lock) {
            Car best = null;
            int bestDist = Integer.MAX_VALUE;
            for (Car car : cars) {
                if (!car.canTake(floor, dir)) continue;
                int dist = Math.abs(car.floor() - floor);
                if (dist < bestDist) { bestDist = dist; best = car; }
            }
            if (best == null) return "unassigned " + floor + " " + dir;
            best.addStop(floor);
            return "assign " + best.name() + " hall " + floor + " " + dir;
        }
    }

    String inside(Car car, int floor) {
        synchronized (lock) {
            car.addStop(floor);
            return car.name() + " inside " + floor;
        }
    }

    String stepAll() {
        synchronized (lock) {
            StringBuilder out = new StringBuilder();
            for (Car car : cars) {
                String line = car.step();
                if (line == null) continue;
                if (out.length() > 0) out.append('\n');
                out.append(line);
            }
            return out.length() == 0 ? null : out.toString();
        }
    }

    String proveLock() {
        synchronized (lock) {
            return "car-lock held " + Thread.holdsLock(lock);
        }
    }
}
