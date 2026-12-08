package dev.spendwise.domain;

import org.springframework.data.jpa.repository.JpaRepository;

public interface IncomeRepository extends JpaRepository<MonthlyIncome, String> {
}
