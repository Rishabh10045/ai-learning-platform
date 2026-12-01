import java.util.*;

// Graphs: build an adjacency list, then pick the traversal. BFS for shortest paths in unweighted graphs and
// grids, DFS for connectivity, Kahn's algorithm (in-degrees) for ordering with cycle detection, Dijkstra for
// non-negative weights. Always track visited nodes.
public class DsaGraphs {
    // LeetCode 200 Number of Islands: BFS flood fill from each unvisited land cell.
    static int numIslands(char[][] grid) {
        int rows = grid.length, cols = grid[0].length, count = 0;
        boolean[][] seen = new boolean[rows][cols];
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) {
            if (grid[r][c] != '1' || seen[r][c]) continue;
            count++;
            Deque<int[]> q = new ArrayDeque<>(List.of(new int[]{r, c}));
            seen[r][c] = true;
            while (!q.isEmpty()) {
                int[] cell = q.poll();
                for (int[] d : dirs) {
                    int nr = cell[0] + d[0], nc = cell[1] + d[1];
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == '1' && !seen[nr][nc]) { seen[nr][nc] = true; q.add(new int[]{nr, nc}); }
                }
            }
        }
        return count;
    }

    // LeetCode 210 Course Schedule II: Kahn's topological sort; fewer than n nodes output means a cycle.
    static int[] findOrder(int n, int[][] prereqs) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] p : prereqs) { adj.get(p[1]).add(p[0]); indeg[p[0]]++; }
        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.add(i);
        int[] order = new int[n];
        int k = 0;
        while (!q.isEmpty()) {
            int c = q.poll();
            order[k++] = c;
            for (int next : adj.get(c)) if (--indeg[next] == 0) q.add(next);
        }
        return k == n ? order : new int[0];
    }

    // LeetCode 743 Network Delay Time: Dijkstra with a min-heap; skip stale heap entries.
    static int networkDelayTime(int[][] times, int n, int k) {
        Map<Integer, List<int[]>> adj = new HashMap<>();
        for (int[] t : times) adj.computeIfAbsent(t[0], x -> new ArrayList<>()).add(new int[]{t[1], t[2]});
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        PriorityQueue<int[]> heap = new PriorityQueue<>(Comparator.comparingInt(x -> x[1]));
        heap.add(new int[]{k, 0});
        while (!heap.isEmpty()) {
            int[] cur = heap.poll();
            if (cur[1] > dist[cur[0]]) continue;
            for (int[] e : adj.getOrDefault(cur[0], List.of())) {
                int nd = cur[1] + e[1];
                if (nd < dist[e[0]]) { dist[e[0]] = nd; heap.add(new int[]{e[0], nd}); }
            }
        }
        int worst = 0;
        for (int i = 1; i <= n; i++) worst = Math.max(worst, dist[i]);
        return worst == Integer.MAX_VALUE ? -1 : worst;
    }

    // LeetCode 994 Rotting Oranges: multi-source BFS, one minute per BFS layer.
    static int orangesRotting(int[][] grid) {
        Deque<int[]> q = new ArrayDeque<>();
        int fresh = 0, minutes = 0;
        for (int r = 0; r < grid.length; r++) for (int c = 0; c < grid[0].length; c++) {
            if (grid[r][c] == 2) q.add(new int[]{r, c});
            else if (grid[r][c] == 1) fresh++;
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        while (!q.isEmpty() && fresh > 0) {
            minutes++;
            for (int size = q.size(); size > 0; size--) {
                int[] cell = q.poll();
                for (int[] d : dirs) {
                    int nr = cell[0] + d[0], nc = cell[1] + d[1];
                    if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length && grid[nr][nc] == 1) { grid[nr][nc] = 2; fresh--; q.add(new int[]{nr, nc}); }
                }
            }
        }
        return fresh == 0 ? minutes : -1;
    }

    public static void main(String[] args) {
        char[][] grid = {"11000".toCharArray(), "11000".toCharArray(), "00100".toCharArray(), "00011".toCharArray()};
        System.out.println("200 numIslands = " + numIslands(grid));
        System.out.println("210 findOrder(4, [[1,0],[2,0],[3,1],[3,2]]) = " + Arrays.toString(findOrder(4, new int[][]{{1, 0}, {2, 0}, {3, 1}, {3, 2}})));
        System.out.println("210 findOrder(2, [[1,0],[0,1]]) = " + Arrays.toString(findOrder(2, new int[][]{{1, 0}, {0, 1}})) + " (cycle)");
        System.out.println("743 networkDelayTime([[2,1,1],[2,3,1],[3,4,1]], 4, 2) = " + networkDelayTime(new int[][]{{2, 1, 1}, {2, 3, 1}, {3, 4, 1}}, 4, 2));
        System.out.println("994 orangesRotting([[2,1,1],[1,1,0],[0,1,1]]) = " + orangesRotting(new int[][]{{2, 1, 1}, {1, 1, 0}, {0, 1, 1}}));
    }
}
