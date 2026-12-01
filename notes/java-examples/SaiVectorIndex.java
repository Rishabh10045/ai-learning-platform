import java.util.*;

// Exact (brute-force) nearest-neighbour search versus an approximate IVF-style index: vectors are bucketed by their
// nearest centroid and a query scans only the closest nprobe buckets. Fewer comparisons, slightly lower recall.
// Metadata filters (city == 'Pune') shrink the candidate set before ranking, as vector stores do with filter expressions.
public class SaiVectorIndex {
    record Item(int id, String city, double[] v) {}

    static double[] unit(double[] a) { double n = 0; for (double x : a) n += x * x; n = Math.sqrt(n); double[] r = new double[a.length]; for (int i = 0; i < a.length; i++) r[i] = a[i] / n; return r; }
    static double dot(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

    public static void main(String[] args) {
        Random r = new Random(42);
        int dims = 32, n = 20_000, k = 10;
        String[] cities = {"Pune", "Mumbai", "Delhi", "Bengaluru"};
        List<Item> items = new ArrayList<>();
        for (int i = 0; i < n; i++) { double[] v = new double[dims]; for (int d = 0; d < dims; d++) v[d] = r.nextGaussian(); items.add(new Item(i, cities[i % 4], unit(v))); }

        int lists = 64;
        double[][] centroids = new double[lists][];
        for (int c = 0; c < lists; c++) centroids[c] = items.get(c * (n / lists)).v();
        List<List<Item>> buckets = new ArrayList<>();
        for (int c = 0; c < lists; c++) buckets.add(new ArrayList<>());
        for (Item it : items) buckets.get(nearest(centroids, it.v(), 1)[0]).add(it);

        int queries = 50;
        List<double[]> qs = new ArrayList<>();
        for (int qi = 0; qi < queries; qi++) { double[] q = new double[dims]; for (int d = 0; d < dims; d++) q[d] = r.nextGaussian(); qs.add(unit(q)); }
        List<Set<Integer>> truths = new ArrayList<>();
        for (double[] q : qs) {
            Set<Integer> truth = new HashSet<>();
            items.stream().sorted(Comparator.comparingDouble((Item it) -> -dot(q, it.v()))).limit(k).forEach(it -> truth.add(it.id()));
            truths.add(truth);
        }
        System.out.println("items=" + n + " dims=" + dims + " k=" + k + " lists=" + lists);
        System.out.println("exact search: " + n + " comparisons per query, recall@10 = 1.00");
        for (int nprobe : new int[]{4, 8, 16, 32}) {
            int comparisons = 0;
            double recallSum = 0;
            for (int qi = 0; qi < queries; qi++) {
                double[] q = qs.get(qi);
                List<Item> cand = new ArrayList<>();
                for (int c : nearest(centroids, q, nprobe)) cand.addAll(buckets.get(c));
                comparisons += cand.size() + lists;
                Set<Integer> truth = truths.get(qi);
                recallSum += cand.stream().sorted(Comparator.comparingDouble((Item it) -> -dot(q, it.v()))).limit(k)
                        .filter(it -> truth.contains(it.id())).count() / (double) k;
            }
            System.out.println(String.format("IVF nprobe=%-2d %5d comparisons per query, recall@10 = %.2f", nprobe, comparisons / queries, recallSum / queries));
        }

        System.out.println("random vectors have no clusters, a worst case; real embeddings cluster, so recall per probe is higher");
        double[] q = items.get(7).v();
        List<Item> filtered = items.stream().filter(it -> it.city().equals("Pune"))
                .sorted(Comparator.comparingDouble((Item it) -> -dot(q, it.v()))).limit(3).toList();
        System.out.println("filter city == 'Pune' first: " + items.stream().filter(it -> it.city().equals("Pune")).count() + " candidates, top ids " + filtered.stream().map(Item::id).toList());
        List<Item> postFiltered = items.stream().sorted(Comparator.comparingDouble((Item it) -> -dot(q, it.v()))).limit(3)
                .filter(it -> it.city().equals("Pune")).toList();
        System.out.println("filter after top-3: only " + postFiltered.size() + " result(s) left " + postFiltered.stream().map(Item::id).toList());
    }

    static int[] nearest(double[][] centroids, double[] v, int count) {
        Integer[] idx = new Integer[centroids.length];
        for (int i = 0; i < idx.length; i++) idx[i] = i;
        Arrays.sort(idx, Comparator.comparingDouble(i -> -dot(centroids[i], v)));
        int[] out = new int[count];
        for (int i = 0; i < count; i++) out[i] = idx[i];
        return out;
    }
}
