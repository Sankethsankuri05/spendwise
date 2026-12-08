async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running on port 8080.");
  }
  if (!response.ok) {
    let message = `Something went wrong (${response.status}).`;
    try {
      const body = await response.json();
      if (body.message) message = body.message;
    } catch {
      /* keep the default message */
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

const send = (method, path, body) => request(path, { method, body: JSON.stringify(body) });

export const api = {
  categories: () => request("/categories"),
  summary: (month) => request(`/months/${month}/summary`),
  expenses: (month) => request(`/months/${month}/expenses`),
  plan: (month, targets, advice = false) =>
    request(`/months/${month}/plan?targets=${targets}&advice=${advice}`),
  setIncome: (month, incomeCents) => send("PUT", `/months/${month}/income`, { incomeCents }),
  addExpense: (expense) => send("POST", "/expenses", expense),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: "DELETE" }),
};
