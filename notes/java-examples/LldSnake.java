/**
 * Snake and Ladder on a board of 10 cells, numbered 1 to 10. Players start at 0, off the board.
 * A ladder start is lower than its end. A snake start is higher than its end.
 * Two jumps may not share a start. A jump may not start on cell 10.
 * Exact landing: position + roll past 10 leaves the player where they were.
 * The dice is injected. takeTurn is synchronized so one roll and the following jump cannot interleave.
 * The main method is one thread and also calls proveTurnLock.
 * Run: java notes/java-examples/LldSnake.java
 * java.util.HashMap: https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html
 */
import java.util.HashMap;
import java.util.Map;

public class LldSnake {
    public static void main(String[] args) {
        Board board = new Board(10);
        System.out.println(board.addJump("ladder", 2, 8));
        System.out.println(board.addJump("snake", 9, 4));
        System.out.println(board.addJump("ladder", 2, 5));
        System.out.println(board.addJump("snake", 10, 1));
        Game game = new Game(board, new FixedDice(2, 3, 3, 5, 1, 2), "P1", "P2");
        while (!game.finished()) System.out.println(game.takeTurn());
        System.out.println(game.winnerLine());
        System.out.println(game.proveTurnLock());
    }
}

interface Dice { int roll(); }

final class FixedDice implements Dice {
    private final int[] rolls;
    private int index;
    FixedDice(int... rolls) { this.rolls = rolls; }
    public int roll() { return rolls[index++]; }
}

final class Board {
    final int last;
    private final Map<Integer, Integer> jumps = new HashMap<>();

    Board(int last) { this.last = last; }

    String addJump(String kind, int start, int end) {
        if (start == last) return "reject start on last " + start;
        if (start < 1 || end < 1 || start > last || end > last || start == end) return "reject bad " + start;
        if ("ladder".equals(kind) && end < start) return "reject ladder down " + start;
        if ("snake".equals(kind) && end > start) return "reject snake up " + start;
        if (jumps.containsKey(start)) return "reject overlap " + start;
        jumps.put(start, end);
        return "ok " + kind + " " + start + " -> " + end;
    }

    int land(int cell) {
        return jumps.getOrDefault(cell, cell);
    }
}

final class Game {
    private final Board board;
    private final Dice dice;
    private final String[] players;
    private final int[] at;
    private final Object turnLock = new Object();
    private int turn;
    private String winner;

    Game(Board board, Dice dice, String... players) {
        this.board = board;
        this.dice = dice;
        this.players = players;
        this.at = new int[players.length];
    }

    boolean finished() { return winner != null; }

    String takeTurn() {
        synchronized (turnLock) {
            if (winner != null) return "done";
            int i = turn % players.length;
            String player = players[i];
            int roll = dice.roll();
            int from = at[i];
            int raw = from + roll;
            if (raw > board.last) {
                turn++;
                return player + " roll " + roll + " from " + from + " to " + from + " stay";
            }
            int landed = board.land(raw);
            at[i] = landed;
            turn++;
            String line = player + " roll " + roll + " from " + from + " to " + raw;
            if (landed != raw) line += " jump " + landed;
            if (landed == board.last) winner = player;
            return line;
        }
    }

    String winnerLine() { return "winner " + winner; }

    String proveTurnLock() {
        synchronized (turnLock) {
            return "turn-lock held " + Thread.holdsLock(turnLock);
        }
    }
}
