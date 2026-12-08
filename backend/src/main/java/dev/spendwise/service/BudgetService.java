package dev.spendwise.service;

import dev.spendwise.domain.Expense;
import dev.spendwise.domain.ExpenseRepository;
import dev.spendwise.domain.IncomeRepository;
import dev.spendwise.domain.MonthlyIncome;
import dev.spendwise.dto.Dtos.CategoryDto;
import dev.spendwise.dto.Dtos.ExpenseDto;
import dev.spendwise.dto.Dtos.ExpenseRequest;
import dev.spendwise.logic.Category;
import dev.spendwise.logic.SummaryCalculator;
import dev.spendwise.logic.SummaryCalculator.Entry;
import dev.spendwise.logic.SummaryCalculator.MonthSummary;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BudgetService {

    private final ExpenseRepository expenses;
    private final IncomeRepository incomes;

    public BudgetService(ExpenseRepository expenses, IncomeRepository incomes) {
        this.expenses = expenses;
        this.incomes = incomes;
    }

    public static YearMonth parseMonth(String text) {
        try {
            return YearMonth.parse(text);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("Month must look like 2026-12");
        }
    }

    public List<CategoryDto> categories() {
        return Arrays.stream(Category.values()).map(c -> new CategoryDto(c.name(), c.label(), c.essential())).toList();
    }

    @Transactional
    public void setIncome(String month, long incomeCents) {
        incomes.save(new MonthlyIncome(parseMonth(month).toString(), incomeCents));
    }

    @Transactional
    public ExpenseDto addExpense(ExpenseRequest request) {
        String note = request.note() == null ? "" : request.note().trim();
        return toDto(expenses.save(new Expense(request.date(), request.category(), request.amountCents(), note)));
    }

    @Transactional
    public void deleteExpense(Long id) {
        if (!expenses.existsById(id)) {
            throw new NotFoundException("Expense not found");
        }
        expenses.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<ExpenseDto> listExpenses(String month) {
        return inMonth(parseMonth(month)).stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public MonthSummary summary(String month) {
        return summary(month, LocalDate.now());
    }

    @Transactional(readOnly = true)
    public MonthSummary summary(String month, LocalDate today) {
        YearMonth ym = parseMonth(month);
        long income = incomes.findById(ym.toString()).map(MonthlyIncome::getIncomeCents).orElse(0L);
        List<Entry> entries = inMonth(ym).stream()
                .map(e -> new Entry(e.getDate(), e.getCategory(), e.getAmountCents())).toList();
        return SummaryCalculator.build(ym, income, entries, today);
    }

    private List<Expense> inMonth(YearMonth ym) {
        return expenses.findByDateBetweenOrderByDateDescIdDesc(ym.atDay(1), ym.atEndOfMonth());
    }

    private ExpenseDto toDto(Expense e) {
        return new ExpenseDto(e.getId(), e.getDate(), e.getCategory().name(), e.getCategory().label(),
                e.getAmountCents(), e.getNote());
    }
}
