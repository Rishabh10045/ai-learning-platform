/**
 * Tic-tac-toe on an N x N board with O(1) win detection per move.
 * Each row, column and the two diagonals keep a running sum: X adds +1, O adds -1.
 * A line is won when its absolute sum reaches n. Moves are validated by Game, not by the caller.
 * Run: java notes/java-examples/LldTicTacToe.java
 */
import java.util.ArrayList;
import java.util.List;

public class LldTicTacToe {
    enum Mark { X, O }
    enum Status { IN_PROGRESS, X_WON, O_WON, DRAW }
    record Move(int row, int col) {}

    static final class Board {
        private final int n;
        private final Mark[][] cells;
        private final int[] rows, cols;
        private int diag, anti, filled;

        Board(int n) {
            this.n = n;
            this.cells = new Mark[n][n];
            this.rows = new int[n];
            this.cols = new int[n];
        }

        boolean isFree(Move m) {
            return m.row() >= 0 && m.row() < n && m.col() >= 0 && m.col() < n && cells[m.row()][m.col()] == null;
        }

        /** Places the mark and returns true when this move completes a line. O(1). */
        boolean place(Move m, Mark mark) {
            int d = mark == Mark.X ? 1 : -1;
            cells[m.row()][m.col()] = mark;
            filled++;
            rows[m.row()] += d;
            cols[m.col()] += d;
            if (m.row() == m.col()) diag += d;
            if (m.row() + m.col() == n - 1) anti += d;
            return Math.abs(rows[m.row()]) == n || Math.abs(cols[m.col()]) == n || Math.abs(diag) == n || Math.abs(anti) == n;
        }

        boolean full() { return filled == n * n; }

        String render() {
            StringBuilder sb = new StringBuilder();
            for (Mark[] row : cells) {
                for (Mark c : row) sb.append(c == null ? '.' : c.name().charAt(0));
                sb.append('/');
            }
            return sb.substring(0, sb.length() - 1);
        }
    }

    static final class Game {
        private final Board board;
        private Mark turn = Mark.X;
        private Status status = Status.IN_PROGRESS;
        private final List<String> log = new ArrayList<>();

        Game(int n) { board = new Board(n); }

        synchronized String play(Mark who, Move m) {
            if (status != Status.IN_PROGRESS) return "rejected " + who + " " + m.row() + "," + m.col() + ": game over";
            if (who != turn) return "rejected " + who + " " + m.row() + "," + m.col() + ": not your turn";
            if (!board.isFree(m)) return "rejected " + who + " " + m.row() + "," + m.col() + ": cell taken or off board";
            boolean won = board.place(m, who);
            if (won) status = who == Mark.X ? Status.X_WON : Status.O_WON;
            else if (board.full()) status = Status.DRAW;
            else turn = turn == Mark.X ? Mark.O : Mark.X;
            return who + " " + m.row() + "," + m.col() + " -> " + status;
        }

        String board() { return board.render(); }
    }

    public static void main(String[] args) {
        Game g = new Game(3);
        System.out.println(g.play(Mark.X, new Move(0, 0)));
        System.out.println(g.play(Mark.X, new Move(1, 1)));
        System.out.println(g.play(Mark.O, new Move(0, 0)));
        System.out.println(g.play(Mark.O, new Move(1, 1)));
        System.out.println(g.play(Mark.X, new Move(0, 1)));
        System.out.println(g.play(Mark.O, new Move(2, 2)));
        System.out.println(g.play(Mark.X, new Move(0, 2)));
        System.out.println(g.play(Mark.O, new Move(2, 0)));
        System.out.println("board " + g.board());

        Game draw = new Game(3);
        int[][] seq = { {0,0},{1,1},{0,1},{0,2},{2,0},{1,0},{1,2},{2,1},{2,2} };
        String last = "";
        for (int i = 0; i < seq.length; i++) last = draw.play(i % 2 == 0 ? Mark.X : Mark.O, new Move(seq[i][0], seq[i][1]));
        System.out.println(last);
        System.out.println("board " + draw.board());

        Game big = new Game(4);
        for (int c = 0; c < 3; c++) { big.play(Mark.X, new Move(0, c)); big.play(Mark.O, new Move(1, c)); }
        System.out.println("4x4 " + big.play(Mark.X, new Move(0, 3)));
    }
}
