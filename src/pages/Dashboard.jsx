import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function Dashboard({ professorAtual, onSair, onAbrirPeca }) {
  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarPecas();
  }, []);

  async function carregarPecas() {
    setCarregando(true);
    setErro("");

    const { data, error } = await supabase
      .from("plays")
      .select(`
        *,
        characters(id),
        auditions(
          id,
          class_groups(id)
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      setErro(error.message);
      console.error(error);
    } else {
      setPecas(data || []);
    }

    setCarregando(false);
  }

  async function criarPeca() {
    const title = window.prompt("Nome da peça:");

    if (!title) return;

    const description = window.prompt("Descrição da peça:", "Nova peça teatral.");

    const { error } = await supabase.from("plays").insert({
      title,
      description,
    });

    if (error) {
      alert(`Erro ao criar peça: ${error.message}`);
      console.error(error);
      return;
    }

    carregarPecas();
  }

  async function editarPeca(peca) {
    const title = window.prompt("Novo nome da peça:", peca.title);

    if (!title) return;

    const description = window.prompt(
      "Nova descrição da peça:",
      peca.description || ""
    );

    const { error } = await supabase
      .from("plays")
      .update({
        title,
        description,
      })
      .eq("id", peca.id);

    if (error) {
      alert(`Erro ao editar peça: ${error.message}`);
      console.error(error);
      return;
    }

    carregarPecas();
  }

  async function apagarPeca(peca) {
    const confirmar = window.confirm(
      `Tem certeza que deseja apagar a peça "${peca.title}"?\n\nIsso também apagará personagens, audições, turmas, alunos, notas e elenco dessa peça.`
    );

    if (!confirmar) return;

    const { error } = await supabase.from("plays").delete().eq("id", peca.id);

    if (error) {
      alert(`Erro ao apagar peça: ${error.message}`);
      console.error(error);
      return;
    }

    carregarPecas();
  }

  return (
    <main className="min-h-screen bg-[#080812]">
      <header className="border-b border-white/10 bg-white/[0.03] px-6 py-5">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">
              Encenna Audição
            </p>

            <h1 className="text-2xl md:text-3xl font-black">
              Painel de Peças
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-2">
              <p className="text-xs text-slate-400">Professor</p>
              <p className="font-bold">
                {professorAtual.name} — {professorAtual.display_area}
              </p>
            </div>

            <button
              onClick={onSair}
              className="rounded-2xl bg-white text-slate-950 px-4 py-3 font-bold"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black">Peças teatrais</h2>
            <p className="text-slate-400">
              As peças são carregadas diretamente do Supabase.
            </p>
          </div>

          <button
            onClick={criarPeca}
            className="rounded-2xl bg-cyan-300 px-5 py-3 font-black text-slate-950"
          >
            + Criar peça
          </button>
        </div>

        {carregando && <p className="text-slate-300">Carregando peças...</p>}

        {erro && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-red-200">
            Erro ao carregar peças: {erro}
          </div>
        )}

        {!carregando && !erro && pecas.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
            <p className="text-slate-300">
              Nenhuma peça encontrada. Clique em “+ Criar peça”.
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {pecas.map((peca) => {
            const totalTurmas =
              peca.auditions?.reduce(
                (total, audicao) =>
                  total + (audicao.class_groups?.length || 0),
                0
              ) || 0;

            return (
              <article
                key={peca.id}
                className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-xl"
              >
                <div className="mb-8">
                  <p className="text-sm text-cyan-300 mb-2">Peça</p>

                  <h3 className="text-2xl font-black">{peca.title}</h3>

                  <p className="mt-3 text-slate-400">
                    {peca.description || "Sem descrição."}
                  </p>

                  <p className="mt-3 text-xs text-slate-500">ID: {peca.id}</p>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="text-2xl font-black">
                      {peca.characters?.length || 0}
                    </p>
                    <p className="text-xs text-slate-400">Personagens</p>
                  </div>

                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="text-2xl font-black">
                      {peca.auditions?.length || 0}
                    </p>
                    <p className="text-xs text-slate-400">Audições</p>
                  </div>

                  <div className="rounded-2xl bg-white/10 p-3">
                    <p className="text-2xl font-black">{totalTurmas}</p>
                    <p className="text-xs text-slate-400">Turmas</p>
                  </div>
                </div>

                <div className="grid gap-3">
                  <button
                    onClick={() => onAbrirPeca(peca)}
                    className="w-full rounded-2xl bg-white px-5 py-3 font-black text-slate-950"
                  >
                    Abrir peça
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => editarPeca(peca)}
                      className="rounded-2xl bg-white/10 px-5 py-3 font-bold text-white"
                    >
                      Editar
                    </button>

                    <button
                      onClick={() => apagarPeca(peca)}
                      className="rounded-2xl bg-red-500/20 px-5 py-3 font-bold text-red-200"
                    >
                      Apagar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}