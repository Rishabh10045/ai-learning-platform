class HldTokenBucket {
    // A single process model with a monotonic clock measured in whole seconds.
    private long lastSecond;
    private long tokens = 10;

    boolean admit(long seconds) {
        if (seconds < lastSecond) throw new IllegalArgumentException("clock reversed");
        long elapsed = Math.min(5, seconds - lastSecond);
        tokens = Math.min(10, tokens + elapsed * 2);
        lastSecond = seconds;
        if (tokens == 0) return false;
        tokens--;
        return true;
    }

    public static void main(String[] args) {
        var bucket = new HldTokenBucket();
        int burst = 0;
        for (int i = 0; i < 11; i++) if (bucket.admit(0)) burst++;
        boolean one = bucket.admit(1), two = bucket.admit(1), three = bucket.admit(1);
        if (burst != 10 || !one || !two || three) throw new AssertionError("Admission budget failed");
        System.out.println("initial admitted: " + burst + " out of 11");
        System.out.println("after one second: " + one + ", " + two + ", " + three);
    }
}
