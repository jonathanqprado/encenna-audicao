import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function LoginProfessor({ onSelecionarProfessor }) {
  const [professores, setProfessores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarProfessores();
  }, []);

  async function carregarProfessores() {
    setCarregando(true);
    setErro("");

    const { data, error } = await supabase
      .from("teachers")
      .select("*")
      .order("display_area", { ascending: true });

    if (error) {
      setErro(error.message);
      console.error(error);
    } else {
      setProfessores(data || []);
    }

    setCarregando(false);
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-10 bg-[radial-gradient(circle_at_top,#1e3a8a_0,#080812_45%,#020617_100%)]">
      <section className="w-full max-w-5xl">
        <div className="text-center mb-10">
          <p className="text-sm uppercase tracking-[0.4em] text-cyan-300 mb-3">
            Encenna
          </p>

          <h1 className="text-4xl md:text-6xl font-black mb-4">
            Sistema de Audição
          </h1>

          <p className="text-slate-300 max-w-2xl mx-auto">
            Selecione o professor para acessar a área de avaliação.
          </p>
        </div>

        {carregando && (
          <p className="text-center text-slate-300">
            Carregando professores...
          </p>
        )}

        {erro && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-center text-red-200">
            Erro ao carregar professores: {erro}
          </div>
        )}

        {!carregando && !erro && professores.length === 0 && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-white/10 p-4 text-center text-slate-300">
            Nenhum professor cadastrado no Supabase.
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-5">
          {professores.map((professor) => (
            <button
              key={professor.id}
              onClick={() => onSelecionarProfessor(professor)}
              className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/10 p-6 text-left shadow-2xl transition hover:-translate-y-1 hover:bg-white/15"
            >
              <div
                className={`absolute inset-0 opacity-20 bg-gradient-to-br ${
                  professor.color || "from-blue-500 to-cyan-400"
                }`}
              />

              <div className="relative">
                <div className="mb-8 h-16 w-16 rounded-2xl bg-white/15 flex items-center justify-center text-2xl font-black">
                  {professor.display_area?.[0] || "P"}
                </div>

                <p className="text-sm text-slate-300">Entrar como</p>

                <h2 className="text-2xl font-bold">{professor.name}</h2>

                <p className="mt-2 text-cyan-200">
                  {professor.display_area}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}