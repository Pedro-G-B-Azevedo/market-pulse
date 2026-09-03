import { ChartCard } from "../components/dashboard/chart-card";
import { SalaryComparisonChart } from "../components/dashboard/salary-comparison-chart";
import { SalaryTable } from "../components/dashboard/salary-table";
import { SourceBreakdownChart } from "../components/dashboard/source-breakdown-chart";
import { StatTile } from "../components/dashboard/stat-tile";
import { TechDemandChart } from "../components/dashboard/tech-demand-chart";
import {
  demandByTechTag,
  jobsBySource,
  jobsWithSalary,
  salaryComparisonBrazilVsUs,
} from "../lib/aggregate";
import { getJobs, getPipelineMeta, getSalarySurvey } from "../lib/data";

const lastUpdatedFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

/**
 * Página única do dashboard (Server Component — sem "use client" aqui: quem
 * precisa rodar no navegador são só os gráficos, que importam por baixo).
 *
 * Todo o trabalho de ler arquivo e agregar dado acontece aqui, uma vez, no
 * servidor — os componentes de gráfico só recebem prop já pronta pra
 * desenhar. Isso mantém a lógica de dado fora dos componentes visuais
 * (testável em `lib/aggregate.test.ts` sem precisar renderizar nada).
 */
export default function DashboardPage() {
  const jobs = getJobs();
  const survey = getSalarySurvey();
  const meta = getPipelineMeta();

  const techDemand = demandByTechTag(jobs, 10);
  const sourceBreakdown = jobsBySource(jobs);
  const salaryComparison = salaryComparisonBrazilVsUs(survey).slice(0, 8);
  const salaryListings = jobsWithSalary(jobs, 15);

  const jobsWithSalaryCount = jobs.filter((job) => job.salary !== null).length;
  const activeSources = Object.values(meta.sources).filter(
    (source) => source.status === "ok",
  ).length;

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Vagas rastreadas" value={jobs.length.toLocaleString("pt-BR")} />
        <StatTile
          label="Fontes ativas"
          value={`${activeSources} de ${Object.keys(meta.sources).length}`}
        />
        <StatTile label="Vagas com salário" value={jobsWithSalaryCount.toLocaleString("pt-BR")} />
        <StatTile
          label="Última atualização"
          value={lastUpdatedFormatter.format(new Date(meta.generatedAt))}
        />
      </div>

      <ChartCard
        title="Tecnologias mais pedidas"
        description="Quantas vagas coletadas mencionam cada tecnologia (uma vaga pode contar em mais de uma)."
      >
        <TechDemandChart data={techDemand} />
      </ChartCard>

      <ChartCard
        title="Salário mediano por linguagem: Brasil x Estados Unidos"
        description="Mediana anual em USD, pesquisa Stack Overflow 2025. Só linguagens com respondentes suficientes nos dois países."
      >
        {salaryComparison.length > 0 ? (
          <SalaryComparisonChart data={salaryComparison} />
        ) : (
          <p className="text-sm text-[var(--color-text-secondary)]">
            Dado insuficiente para comparação ainda.
          </p>
        )}
      </ChartCard>

      <ChartCard
        title="Vagas por fonte"
        description="De onde vêm as vagas rastreadas nesta coleta."
      >
        <SourceBreakdownChart data={sourceBreakdown} />
      </ChartCard>

      <ChartCard
        title="Vagas com salário informado"
        description="Lista das vagas coletadas que trazem valor de salário estruturado na fonte original."
      >
        <SalaryTable jobs={salaryListings} />
      </ChartCard>
    </div>
  );
}
