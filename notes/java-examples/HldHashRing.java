import java.util.TreeMap;

class HldHashRing {
    static String owner(TreeMap<Integer, String> ring, int position) {
        var clockwise = ring.ceilingEntry(position);
        return (clockwise == null ? ring.firstEntry() : clockwise).getValue();
    }

    public static void main(String[] args) {
        // Positions are already hashed. Each entry can represent a virtual node.
        var ring = new TreeMap<Integer, String>();
        ring.put(20, "A");
        ring.put(60, "B");
        ring.put(90, "A");
        String before = owner(ring, 35);
        ring.put(40, "C");
        String after = owner(ring, 35);
        if (!before.equals("B") || !after.equals("C") ||
            !owner(ring, 55).equals("B") || !owner(ring, 99).equals("A")) {
            throw new AssertionError("Clockwise ownership failed");
        }
        System.out.println("position 35: " + before + " -> " + after);
        System.out.println("position 55: " + owner(ring, 55));
        System.out.println("wrap at 99: " + owner(ring, 99));
    }
}
