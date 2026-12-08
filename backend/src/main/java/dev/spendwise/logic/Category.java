package dev.spendwise.logic;

/** Spending areas. Essential ones are never suggested for cuts. */
public enum Category {
    RENT("Rent", true),
    BILLS("Bills & utilities", true),
    GROCERIES("Groceries", true),
    TRANSPORT("Transport", true),
    HEALTH("Health", true),
    EATING_OUT("Eating out", false),
    SHOPPING("Shopping", false),
    ENTERTAINMENT("Entertainment", false),
    SUBSCRIPTIONS("Subscriptions", false),
    TRAVEL("Travel", false),
    OTHER("Other", false);

    private final String label;
    private final boolean essential;

    Category(String label, boolean essential) {
        this.label = label;
        this.essential = essential;
    }

    public String label() {
        return label;
    }

    public boolean essential() {
        return essential;
    }

    /** Paid once a month, so the end-of-month projection counts it once instead of scaling it by pace. */
    public boolean fixedMonthly() {
        return this == RENT || this == BILLS;
    }
}
