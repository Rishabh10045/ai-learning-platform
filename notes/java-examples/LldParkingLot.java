/**
 * Parking lot core: one floor, spots that accept a vehicle only when the spot type allows it.
 * Not thread-safe. Two threads can both see a free spot. A real fix is one lock around park/leave.
 * Run: java notes/java-examples/LldParkingLot.java
 * Java Language Specification 21: https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html
 */
public class LldParkingLot {
    public static void main(String[] args) {
        Lot lot = new Lot();
        lot.add(new Spot("C1", "compact"));
        lot.add(new Spot("L1", "large"));
        System.out.println(lot.park(new Vehicle("car-1", "car")));
        System.out.println(lot.park(new Vehicle("bike-1", "bike")));
        System.out.println(lot.park(new Vehicle("car-2", "car")));
        System.out.println(lot.leave("L1"));
        System.out.println(lot.park(new Vehicle("car-2", "car")));
    }
}

final class Vehicle {
    final String id;
    final String type;
    Vehicle(String id, String type) { this.id = id; this.type = type; }
}

final class Spot {
    final String id;
    final String size;
    String vehicleId;
    Spot(String id, String size) { this.id = id; this.size = size; }
    boolean fits(String type) {
        if ("bike".equals(type)) return true;
        if ("car".equals(type)) return "large".equals(size);
        return false;
    }
}

final class Lot {
    private final java.util.List<Spot> spots = new java.util.ArrayList<>();
    void add(Spot spot) { spots.add(spot); }
    String park(Vehicle vehicle) {
        for (Spot spot : spots) {
            if (spot.vehicleId == null && spot.fits(vehicle.type)) {
                spot.vehicleId = vehicle.id;
                return "parked " + vehicle.id + " " + spot.id;
            }
        }
        return "rejected " + vehicle.id;
    }
    String leave(String spotId) {
        for (Spot spot : spots) {
            if (spot.id.equals(spotId) && spot.vehicleId != null) {
                String id = spot.vehicleId;
                spot.vehicleId = null;
                return "left " + id + " " + spotId;
            }
        }
        return "empty " + spotId;
    }
}
