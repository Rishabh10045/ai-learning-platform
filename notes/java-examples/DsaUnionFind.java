import java.util.*;

// Union-Find (disjoint set union): find(x) returns the representative of x's set, union(a, b) merges two sets.
// With path compression and union by size, a sequence of m operations runs in O(m * alpha(n)), where alpha is the
// inverse Ackermann function and is at most 4 for any practical n. It answers "are these connected?" as edges arrive.
public class DsaUnionFind {
    static final class DSU {
        private final int[] parent, size;
        int sets;
        DSU(int n) { parent = new int[n]; size = new int[n]; sets = n; for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; } }
        int find(int x) {
            while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }   // path halving
            return x;
        }
        boolean union(int a, int b) {
            int ra = find(a), rb = find(b);
            if (ra == rb) return false;                       // already connected: this edge closes a cycle
            if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
            parent[rb] = ra; size[ra] += size[rb]; sets--;
            return true;
        }
        int sizeOf(int x) { return size[find(x)]; }
    }

    // LeetCode 1319 Number of Operations to Make Network Connected: need n - 1 cables; answer is components - 1.
    static int makeConnected(int n, int[][] connections) {
        if (connections.length < n - 1) return -1;
        DSU d = new DSU(n);
        for (int[] c : connections) d.union(c[0], c[1]);
        return d.sets - 1;
    }

    // LeetCode 990 Satisfiability of Equality Equations: union all "==" first, then every "!=" must span two sets.
    static boolean equationsPossible(String[] equations) {
        DSU d = new DSU(26);
        for (String e : equations) if (e.charAt(1) == '=') d.union(e.charAt(0) - 'a', e.charAt(3) - 'a');
        for (String e : equations) if (e.charAt(1) == '!' && d.find(e.charAt(0) - 'a') == d.find(e.charAt(3) - 'a')) return false;
        return true;
    }

    // LeetCode 947 Most Stones Removed: stones sharing a row or column form one set; removable = stones - sets.
    static int removeStones(int[][] stones) {
        DSU d = new DSU(stones.length);
        Map<Integer, Integer> rowOwner = new HashMap<>(), colOwner = new HashMap<>();
        for (int i = 0; i < stones.length; i++) {
            Integer r = rowOwner.putIfAbsent(stones[i][0], i), c = colOwner.putIfAbsent(stones[i][1], i);
            if (r != null) d.union(i, r);
            if (c != null) d.union(i, c);
        }
        return stones.length - d.sets;
    }

    // LeetCode 2316 Count Unreachable Pairs: sum size * (nodes not yet counted) over components.
    static long countPairs(int n, int[][] edges) {
        DSU d = new DSU(n);
        for (int[] e : edges) d.union(e[0], e[1]);
        long pairs = 0, remaining = n;
        for (int i = 0; i < n; i++) if (d.find(i) == i) { remaining -= d.sizeOf(i); pairs += (long) d.sizeOf(i) * remaining; }
        return pairs;
    }

    // LeetCode 721 Accounts Merge: union accounts that share an email, then group emails by root (sorted for output).
    static List<List<String>> accountsMerge(List<List<String>> accounts) {
        DSU d = new DSU(accounts.size());
        Map<String, Integer> owner = new HashMap<>();
        for (int i = 0; i < accounts.size(); i++)
            for (String email : accounts.get(i).subList(1, accounts.get(i).size())) {
                Integer prev = owner.putIfAbsent(email, i);
                if (prev != null) d.union(i, prev);
            }
        Map<Integer, TreeSet<String>> groups = new TreeMap<>();
        owner.forEach((email, i) -> groups.computeIfAbsent(d.find(i), k -> new TreeSet<>()).add(email));
        List<List<String>> out = new ArrayList<>();
        groups.forEach((root, emails) -> { List<String> row = new ArrayList<>(); row.add(accounts.get(root).get(0)); row.addAll(emails); out.add(row); });
        return out;
    }

    public static void main(String[] args) {
        System.out.println("1319 makeConnected(4, [[0,1],[0,2],[1,2]]) = " + makeConnected(4, new int[][] {{0, 1}, {0, 2}, {1, 2}}));
        System.out.println("990 equationsPossible([a==b, b!=a]) = " + equationsPossible(new String[] {"a==b", "b!=a"}) + ", ([b==a, a==b]) = " + equationsPossible(new String[] {"b==a", "a==b"}));
        System.out.println("947 removeStones(6 stones) = " + removeStones(new int[][] {{0, 0}, {0, 1}, {1, 0}, {1, 2}, {2, 1}, {2, 2}}));
        System.out.println("2316 countPairs(7, 5 edges) = " + countPairs(7, new int[][] {{0, 2}, {0, 5}, {2, 4}, {1, 6}, {5, 4}}));
        System.out.println("721 accountsMerge = " + accountsMerge(List.of(
            List.of("John", "johnsmith@mail.com", "john_newyork@mail.com"), List.of("John", "johnsmith@mail.com", "john00@mail.com"),
            List.of("Mary", "mary@mail.com"), List.of("John", "johnnybravo@mail.com"))));
    }
}
