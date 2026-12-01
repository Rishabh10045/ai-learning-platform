import java.util.*;

// JVM memory areas: each thread has its own stack (frames, locals); objects live on the shared heap;
// class metadata lives in Metaspace. Deep recursion exhausts the stack; retained objects exhaust the heap.
public class JavaJvmMemory {
    static int depth = 0;
    static void recurse() { depth++; recurse(); }

    static long counter = 0;                                             // static field: reachable from the class, lives on the heap
    record Seat(String id) {}

    static int sumLocal(int n) { int local = 0; for (int i = 1; i <= n; i++) local += i; return local; } // local lives in this frame

    public static void main(String[] args) throws Exception {
        System.out.println("sum via locals = " + sumLocal(10));
        // A thread with a small stack overflows sooner: stack size is per thread (-Xss or Thread constructor).
        int[] small = new int[1], big = new int[1];
        Thread t1 = new Thread(null, () -> { try { recurse(); } catch (StackOverflowError e) { small[0] = depth; } }, "small", 256 * 1024);
        t1.start(); t1.join(); depth = 0;
        Thread t2 = new Thread(null, () -> { try { recurse(); } catch (StackOverflowError e) { big[0] = depth; } }, "big", 8 * 1024 * 1024);
        t2.start(); t2.join();
        System.out.println("StackOverflowError caught in both threads: " + (small[0] > 0 && big[0] > 0));
        System.out.println("bigger stack allows deeper recursion: " + (big[0] > small[0]));

        // Two references, one heap object: the reference is copied, the object is not.
        Seat a = new Seat("A1"); Seat b = a;
        System.out.println("same heap object: " + (a == b));

        // A static collection that only grows is the classic heap leak: everything it holds stays reachable.
        List<byte[]> leak = new ArrayList<>();
        for (int i = 0; i < 64; i++) leak.add(new byte[16 * 1024]);
        System.out.println("retained by static-style list: " + leak.size() * 16 + " KB");
        leak.clear();
        System.out.println("after clear the arrays are unreachable and collectable: " + leak.isEmpty());
        Runtime rt = Runtime.getRuntime();
        System.out.println("heap max is set by -Xmx and is positive: " + (rt.maxMemory() > 0));
    }
}
