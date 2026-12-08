package dev.spendwise.web;

import dev.spendwise.dto.Dtos.CategoryDto;
import dev.spendwise.dto.Dtos.ExpenseDto;
import dev.spendwise.dto.Dtos.ExpenseRequest;
import dev.spendwise.dto.Dtos.IncomeRequest;
import dev.spendwise.dto.Dtos.PlanResponse;
import dev.spendwise.logic.SummaryCalculator.MonthSummary;
import dev.spendwise.service.BudgetService;
import dev.spendwise.service.PlanService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class BudgetController {

    private final BudgetService budget;
    private final PlanService plans;

    public BudgetController(BudgetService budget, PlanService plans) {
        this.budget = budget;
        this.plans = plans;
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return budget.categories();
    }

    @PutMapping("/months/{month}/income")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setIncome(@PathVariable String month, @Valid @RequestBody IncomeRequest request) {
        budget.setIncome(month, request.incomeCents());
    }

    @GetMapping("/months/{month}/summary")
    public MonthSummary summary(@PathVariable String month) {
        return budget.summary(month);
    }

    @GetMapping("/months/{month}/expenses")
    public List<ExpenseDto> expenses(@PathVariable String month) {
        return budget.listExpenses(month);
    }

    /** advice=false (default) returns only the savings math; advice=true also asks the AI advisor. */
    @GetMapping("/months/{month}/plan")
    public PlanResponse plan(@PathVariable String month,
                             @RequestParam(defaultValue = "10,15,20") List<Integer> targets,
                             @RequestParam(defaultValue = "false") boolean advice) {
        return plans.plan(month, targets, advice);
    }

    @PostMapping("/expenses")
    @ResponseStatus(HttpStatus.CREATED)
    public ExpenseDto addExpense(@Valid @RequestBody ExpenseRequest request) {
        return budget.addExpense(request);
    }

    @DeleteMapping("/expenses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteExpense(@PathVariable Long id) {
        budget.deleteExpense(id);
    }
}
