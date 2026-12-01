import java.util.*;

// A tiny model of generational collection (the idea behind G1 young/mixed collections):
// most objects die young, so collecting the young area is cheap; survivors age and get promoted to old.
public class JavaGcGenerations {
    record Obj(int id, boolean longLived) {}
    static final int PROMOTE_AGE = 3;

    public static void main(String[] args) {
        Map<Obj, Integer> young = new LinkedHashMap<>();                 // object -> age (number of young GCs survived)
        List<Obj> old = new ArrayList<>();
        Set<Obj> roots = new HashSet<>();
        int next = 0, youngGcs = 0, copied = 0, freed = 0;
        for (int request = 1; request <= 12; request++) {
            for (int i = 0; i < 10; i++) {                               // each request allocates 10 objects
                Obj o = new Obj(next++, i == 0);                         // only one per request is long-lived (cache entry)
                young.put(o, 0);
                if (o.longLived()) roots.add(o);
            }
            if (young.size() >= 30) {                                    // young area full -> young GC
                youngGcs++;
                Iterator<Map.Entry<Obj, Integer>> it = young.entrySet().iterator();
                Map<Obj, Integer> survivors = new LinkedHashMap<>();
                while (it.hasNext()) {
                    var e = it.next();
                    if (!roots.contains(e.getKey())) { freed++; continue; }   // unreachable: nothing to copy
                    int age = e.getValue() + 1; copied++;
                    if (age >= PROMOTE_AGE) old.add(e.getKey()); else survivors.put(e.getKey(), age);
                }
                young = survivors;
            }
        }
        System.out.println("allocated=" + next + " youngGCs=" + youngGcs);
        System.out.println("freed in young=" + freed + " copied survivors=" + copied);
        System.out.println("promoted to old=" + old.size() + " still young=" + young.size());
        System.out.printf("young GC work is proportional to live objects: copied %d of %d scanned%n", copied, copied + freed);
    }
}
