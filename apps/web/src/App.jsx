import AnalysisResultsCard from "./components/AnalysisResultsCard";
import AnalyzeCard from "./components/AnalyzeCard";
import CreateExpenseCard from "./components/CreateExpenseCard";
import ExpensesMatchingCard from "./components/ExpensesMatchingCard";
import HeaderBar from "./components/HeaderBar";
import UploadCard from "./components/UploadCard";

export default function App() {
  return (
    <main className="theme-shell mx-auto max-w-6xl px-4 py-8">
      <HeaderBar />

      <section className="workflow-stack mb-8">
        <UploadCard />
        <div className="workflow-separator" />
        <AnalyzeCard />
        <div className="workflow-separator" />
        <AnalysisResultsCard />
      </section>

      <section className="mb-6 grid gap-4 md:grid-cols-2">
        <CreateExpenseCard />
        <ExpensesMatchingCard />
      </section>
    </main>
  );
}
