/**
 * Parking lot: two floors, compact and large spots, a ticket, and an hourly fee policy.
 * park and leave take one lock so the free-spot check and the write cannot split.
 * main is one thread and also calls proveLock.
 * Run: java notes/java-examples/LldParkingLot.java
 * ReentrantLock is the JDK form of the same idea: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html
 */
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class LldParkingLot {
    public static void main(String[] args) {
        Lot lot = new Lot(new HourlyFee(10));
        lot.add(new Spot("F1", "C1", "compact"));
        lot.add(new Spot("F1", "L1", "large"));
        lot.add(new Spot("F2", "L2", "large"));
        System.out.println(lot.park(new Vehicle("car-1", "car"), 1));
        System.out.println(lot.park(new Vehicle("bike-1", "bike"), 1));
        System.out.println(lot.park(new Vehicle("car-2", "car"), 1));
        System.out.println(lot.park(new Vehicle("car-3", "car"), 1));
        System.out.println(lot.leave("T1", 3));
        System.out.println(lot.park(new Vehicle("car-3", "car"), 3));
        System.out.println(lot.proveLock());
    }
}

interface FeePolicy { int fee(int hours); }

final class HourlyFee implements FeePolicy {
    private final int perHour;
    HourlyFee(int perHour) { this.perHour = perHour; }
    public int fee(int hours) { return Math.max(0, hours) * perHour; }
}

final class Vehicle {
    final String id;
    final String type;
    Vehicle(String id, String type) { this.id = id; this.type = type; }
}

final class Spot {
    final String floorId;
    final String id;
    final String size;
    String vehicleId;
    Spot(String floorId, String id, String size) {
        this.floorId = floorId;
        this.id = id;
        this.size = size;
    }
    boolean fits(String type) {
        if (vehicleId != null) return false;
        if ("bike".equals(type)) return true;
        if ("car".equals(type)) return "large".equals(size);
        return false;
    }
}

final class Ticket {
    final String id;
    final String vehicleId;
    final Spot spot;
    final int fromHour;
    Ticket(String id, String vehicleId, Spot spot, int fromHour) {
        this.id = id;
        this.vehicleId = vehicleId;
        this.spot = spot;
        this.fromHour = fromHour;
    }
}

final class Lot {
    private final FeePolicy fees;
    private final List<Spot> spots = new ArrayList<>();
    private final Map<String, Ticket> open = new LinkedHashMap<>();
    private final Object lock = new Object();
    private int next = 1;

    Lot(FeePolicy fees) { this.fees = fees; }
    void add(Spot spot) { spots.add(spot); }

    String park(Vehicle vehicle, int hour) {
        synchronized (lock) {
            for (Spot spot : spots) {
                if (!spot.fits(vehicle.type)) continue;
                spot.vehicleId = vehicle.id;
                String id = "T" + next++;
                open.put(id, new Ticket(id, vehicle.id, spot, hour));
                return "parked " + vehicle.id + " " + spot.floorId + " " + spot.id + " ticket " + id;
            }
            return "rejected " + vehicle.id;
        }
    }

    String leave(String ticketId, int hour) {
        synchronized (lock) {
            Ticket ticket = open.remove(ticketId);
            if (ticket == null) return "unknown " + ticketId;
            ticket.spot.vehicleId = null;
            int hours = hour - ticket.fromHour;
            return "left " + ticket.vehicleId + " " + ticket.spot.id + " hours " + hours + " fee " + fees.fee(hours);
        }
    }

    String proveLock() {
        synchronized (lock) {
            return "spot-lock held " + Thread.holdsLock(lock);
        }
    }
}
