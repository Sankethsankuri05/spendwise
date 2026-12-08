package dev.spendwise.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** The pay received for one month, keyed by "yyyy-MM". */
@Entity
@Table(name = "monthly_income")
public class MonthlyIncome {

    @Id
    @Column(length = 7)
    private String month;

    @Column(nullable = false)
    private long incomeCents;

    protected MonthlyIncome() {
    }

    public MonthlyIncome(String month, long incomeCents) {
        this.month = month;
        this.incomeCents = incomeCents;
    }

    public String getMonth() {
        return month;
    }

    public long getIncomeCents() {
        return incomeCents;
    }
}
