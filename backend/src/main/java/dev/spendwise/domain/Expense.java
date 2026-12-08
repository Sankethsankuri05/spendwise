package dev.spendwise.domain;

import dev.spendwise.logic.Category;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "expenses")
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Category category;

    @Column(nullable = false)
    private long amountCents;

    @Column(nullable = false, length = 60)
    private String note;

    protected Expense() {
    }

    public Expense(LocalDate date, Category category, long amountCents, String note) {
        this.date = date;
        this.category = category;
        this.amountCents = amountCents;
        this.note = note;
    }

    public Long getId() {
        return id;
    }

    public LocalDate getDate() {
        return date;
    }

    public Category getCategory() {
        return category;
    }

    public long getAmountCents() {
        return amountCents;
    }

    public String getNote() {
        return note;
    }
}
