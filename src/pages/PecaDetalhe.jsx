import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { supabase } from "../lib/supabase";

export default function PecaDetalhe({ peca, professorAtual, onVoltar }) {
  const [aba, setAba] = useState("audicoes");

  const [personagens, setPersonagens] = useState([]);
  const [audicoes, setAudicoes] = useState([]);
  const [turmas, setTurmas] = useState([]);
  const [alunos, setAlunos] = useState([]);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [escalacoes, setEscalacoes] = useState([]);

  const [audicaoSelecionadaId, setAudicaoSelecionadaId] = useState("");
  const [turmaSelecionadaId, setTurmaSelecionadaId] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [salvandoAlunoId, setSalvandoAlunoId] = useState(null);

  const sensores = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    carregarDadosDaPeca();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peca.id]);

  useEffect(() => {
    const canal = supabase
      .channel(`peca-${peca.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "characters" },
        () => carregarDadosDaPeca()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "auditions" },
        () => carregarDadosDaPeca()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "class_groups" },
        () => carregarDadosDaPeca()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () => carregarDadosDaPeca()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "evaluations" },
        () => carregarDadosDaPeca()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cast_assignments" },
        () => carregarDadosDaPeca()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peca.id]);

  async function carregarDadosDaPeca() {
    setCarregando(true);
    setErro("");

    const [
      personagensRes,
      audicoesRes,
      turmasRes,
      alunosRes,
      avaliacoesRes,
    ] = await Promise.all([
      supabase
        .from("characters")
        .select("*")
        .eq("play_id", peca.id)
        .order("sort_order", { ascending: true }),

      supabase
        .from("auditions")
        .select("*")
        .eq("play_id", peca.id)
        .order("created_at", { ascending: true }),

      supabase
        .from("class_groups")
        .select("*, auditions!inner(play_id)")
        .eq("auditions.play_id", peca.id)
        .order("created_at", { ascending: true }),

      supabase
        .from("students")
        .select("*, class_groups!inner(auditions!inner(play_id))")
        .eq("class_groups.auditions.play_id", peca.id)
        .order("created_at", { ascending: true }),

      supabase
        .from("evaluations")
        .select("*, teachers(name, display_area)")
        .order("created_at", { ascending: true }),
    ]);

    if (personagensRes.error) {
      console.error(personagensRes.error);
      setErro(personagensRes.error.message);
    }

    if (audicoesRes.error) {
      console.error(audicoesRes.error);
      setErro(audicoesRes.error.message);
    }

    if (turmasRes.error) {
      console.error(turmasRes.error);
      setErro(turmasRes.error.message);
    }

    if (alunosRes.error) {
      console.error(alunosRes.error);
      setErro(alunosRes.error.message);
    }

    if (avaliacoesRes.error) {
      console.error(avaliacoesRes.error);
      setErro(avaliacoesRes.error.message);
    }

    const personagensData = personagensRes.data || [];
    const audicoesData = audicoesRes.data || [];
    const turmasData = turmasRes.data || [];
    const alunosData = alunosRes.data || [];
    const avaliacoesData = avaliacoesRes.data || [];

    let escalacoesData = [];

    if (turmasData.length > 0) {
      const idsTurmas = turmasData.map((turma) => turma.id);

      const escalacoesRes = await supabase
        .from("cast_assignments")
        .select("*, students(*), characters(*)")
        .in("class_group_id", idsTurmas);

      if (escalacoesRes.error) {
        console.error(escalacoesRes.error);
        setErro(escalacoesRes.error.message);
      } else {
        escalacoesData = escalacoesRes.data || [];
      }
    }

    setPersonagens(personagensData);
    setAudicoes(audicoesData);
    setTurmas(turmasData);
    setAlunos(alunosData);
    setAvaliacoes(avaliacoesData);
    setEscalacoes(escalacoesData);

    if (audicoesData.length > 0) {
      const audicaoAtualAindaExiste = audicoesData.some(
        (audicao) => audicao.id === audicaoSelecionadaId
      );

      if (!audicaoSelecionadaId || !audicaoAtualAindaExiste) {
        setAudicaoSelecionadaId(audicoesData[0].id);
      }
    } else {
      setAudicaoSelecionadaId("");
    }

    if (turmasData.length > 0) {
      const turmaAtualAindaExiste = turmasData.some(
        (turma) => turma.id === turmaSelecionadaId
      );

      if (!turmaSelecionadaId || !turmaAtualAindaExiste) {
        setTurmaSelecionadaId(turmasData[0].id);
      }
    } else {
      setTurmaSelecionadaId("");
    }

    setCarregando(false);
  }

  const turmasDaAudicaoSelecionada = useMemo(() => {
    return turmas.filter((turma) => turma.audition_id === audicaoSelecionadaId);
  }, [turmas, audicaoSelecionadaId]);

  const alunosDaTurmaSelecionada = useMemo(() => {
    return alunos.filter((aluno) => aluno.class_group_id === turmaSelecionadaId);
  }, [alunos, turmaSelecionadaId]);

  useEffect(() => {
    if (!audicaoSelecionadaId) return;

    const turmaAindaExisteNaAudicao = turmasDaAudicaoSelecionada.some(
      (turma) => turma.id === turmaSelecionadaId
    );

    if (!turmaAindaExisteNaAudicao && turmasDaAudicaoSelecionada.length > 0) {
      setTurmaSelecionadaId(turmasDaAudicaoSelecionada[0].id);
    }

    if (turmasDaAudicaoSelecionada.length === 0) {
      setTurmaSelecionadaId("");
    }
  }, [audicaoSelecionadaId, turmasDaAudicaoSelecionada, turmaSelecionadaId]);

  function pegarAvaliacaoDoProfessor(alunoId) {
    return avaliacoes.find(
      (avaliacao) =>
        avaliacao.student_id === alunoId &&
        avaliacao.teacher_id === professorAtual.id
    );
  }

  function pegarAvaliacoesDoAluno(alunoId) {
    return avaliacoes.filter((avaliacao) => avaliacao.student_id === alunoId);
  }

  function calcularMedias(alunoId) {
    const avaliacoesDoAluno = pegarAvaliacoesDoAluno(alunoId);

    if (avaliacoesDoAluno.length === 0) {
      return {
        musica: null,
        danca: null,
        teatro: null,
        geral: null,
      };
    }

    const musicas = avaliacoesDoAluno
      .map((avaliacao) => Number(avaliacao.music_score))
      .filter((nota) => !Number.isNaN(nota));

    const dancas = avaliacoesDoAluno
      .map((avaliacao) => Number(avaliacao.dance_score))
      .filter((nota) => !Number.isNaN(nota));

    const teatros = avaliacoesDoAluno
      .map((avaliacao) => Number(avaliacao.acting_score))
      .filter((nota) => !Number.isNaN(nota));

    const media = (lista) => {
      if (lista.length === 0) return null;
      return lista.reduce((soma, valor) => soma + valor, 0) / lista.length;
    };

    const musica = media(musicas);
    const danca = media(dancas);
    const teatro = media(teatros);

    const valoresGerais = [musica, danca, teatro].filter(
      (valor) => valor !== null && !Number.isNaN(valor)
    );

    const geral = media(valoresGerais);

    return {
      musica,
      danca,
      teatro,
      geral,
    };
  }

  function formatarNota(valor) {
    if (valor === null || valor === undefined || Number.isNaN(valor)) {
      return "-";
    }

    return Number(valor).toFixed(1);
  }

  function gerarSugestao(alunoId) {
    const medias = calcularMedias(alunoId);

    if (medias.geral === null) return "Aguardando notas";

    const areas = [
      ["Música", medias.musica || 0],
      ["Dança", medias.danca || 0],
      ["Teatro", medias.teatro || 0],
    ];

    const maiorArea = areas.sort((a, b) => b[1] - a[1])[0];

    if (medias.geral >= 8.5) {
      return `Forte para principal / destaque em ${maiorArea[0]}`;
    }

    if (medias.geral >= 7) {
      return `Bom potencial / destaque em ${maiorArea[0]}`;
    }

    if (medias.geral >= 5) {
      return `Possível apoio / precisa observar ${maiorArea[0]}`;
    }

    return "Baixa média / avaliar com cuidado";
  }

  function pegarEscalacaoDoPersonagem(personagemId) {
    return escalacoes.find(
      (escala) =>
        escala.class_group_id === turmaSelecionadaId &&
        escala.character_id === personagemId
    );
  }

  function alunoJaEscalado(alunoId) {
    return escalacoes.some(
      (escala) =>
        escala.class_group_id === turmaSelecionadaId &&
        escala.student_id === alunoId
    );
  }

  async function salvarEscalacao(personagemId, alunoId) {
    if (!turmaSelecionadaId) {
      alert("Selecione uma turma antes de escalar o elenco.");
      return;
    }

    const { error } = await supabase.from("cast_assignments").upsert(
      {
        class_group_id: turmaSelecionadaId,
        character_id: personagemId,
        student_id: alunoId,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "class_group_id,character_id",
      }
    );

    if (error) {
      alert(`Erro ao salvar escalação: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function removerEscalacao(personagemId) {
    const confirmar = window.confirm("Remover aluno deste personagem?");

    if (!confirmar) return;

    const { error } = await supabase
      .from("cast_assignments")
      .delete()
      .eq("class_group_id", turmaSelecionadaId)
      .eq("character_id", personagemId);

    if (error) {
      alert(`Erro ao remover escalação: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  function aoFinalizarArraste(event) {
    const { active, over } = event;

    if (!over) return;

    const alunoId = active.data.current?.alunoId;
    const personagemId = over.data.current?.personagemId;

    if (!alunoId || !personagemId) return;

    salvarEscalacao(personagemId, alunoId);
  }

  async function criarPersonagem() {
    const name = window.prompt("Nome do personagem:");
    if (!name) return;

    const importance = window.prompt(
      "Importância do personagem. Ex: Principal, Coadjuvante, Apoio:",
      "Personagem"
    );

    const notes = window.prompt("Observações do personagem:", "");

    const { error } = await supabase.from("characters").insert({
      play_id: peca.id,
      name,
      importance: importance || "Personagem",
      notes,
      sort_order: personagens.length + 1,
    });

    if (error) {
      alert(`Erro ao criar personagem: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function editarPersonagem(personagem) {
    const name = window.prompt("Novo nome do personagem:", personagem.name);
    if (!name) return;

    const importance = window.prompt(
      "Importância do personagem:",
      personagem.importance || "Personagem"
    );

    const notes = window.prompt(
      "Observações do personagem:",
      personagem.notes || ""
    );

    const { error } = await supabase
      .from("characters")
      .update({
        name,
        importance,
        notes,
      })
      .eq("id", personagem.id);

    if (error) {
      alert(`Erro ao editar personagem: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function apagarPersonagem(personagem) {
    const confirmar = window.confirm(
      `Tem certeza que deseja apagar o personagem "${personagem.name}"?`
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("characters")
      .delete()
      .eq("id", personagem.id);

    if (error) {
      alert(`Erro ao apagar personagem: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function criarAudicao() {
    const title = window.prompt("Nome da audição:");
    if (!title) return;

    const { error } = await supabase.from("auditions").insert({
      play_id: peca.id,
      title,
    });

    if (error) {
      alert(`Erro ao criar audição: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function editarAudicao(audicao) {
    const title = window.prompt("Novo nome da audição:", audicao.title);
    if (!title) return;

    const { error } = await supabase
      .from("auditions")
      .update({ title })
      .eq("id", audicao.id);

    if (error) {
      alert(`Erro ao editar audição: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function apagarAudicao(audicao) {
    const confirmar = window.confirm(
      `Tem certeza que deseja apagar a audição "${audicao.title}"?\n\nIsso apagará também as turmas, alunos, notas e escalações dentro dela.`
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("auditions")
      .delete()
      .eq("id", audicao.id);

    if (error) {
      alert(`Erro ao apagar audição: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function criarTurma(audicaoIdRecebida) {
    const audition_id = audicaoIdRecebida || audicaoSelecionadaId;

    if (!audition_id) {
      alert("Crie ou selecione uma audição primeiro.");
      return;
    }

    const name = window.prompt("Nome da turma. Ex: Turma Terça:");
    if (!name) return;

    const day_label = window.prompt("Dia da turma. Ex: Terça-feira:", "");
    const time_label = window.prompt("Horário da turma. Ex: 16h:", "");

    const { error } = await supabase.from("class_groups").insert({
      audition_id,
      name,
      day_label,
      time_label,
    });

    if (error) {
      alert(`Erro ao criar turma: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function editarTurma(turma) {
    const name = window.prompt("Novo nome da turma:", turma.name);
    if (!name) return;

    const day_label = window.prompt("Dia da turma:", turma.day_label || "");
    const time_label = window.prompt("Horário da turma:", turma.time_label || "");

    const { error } = await supabase
      .from("class_groups")
      .update({
        name,
        day_label,
        time_label,
      })
      .eq("id", turma.id);

    if (error) {
      alert(`Erro ao editar turma: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function apagarTurma(turma) {
    const confirmar = window.confirm(
      `Tem certeza que deseja apagar a turma "${turma.name}"?\n\nIsso apagará também alunos, notas e escalações dessa turma.`
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("class_groups")
      .delete()
      .eq("id", turma.id);

    if (error) {
      alert(`Erro ao apagar turma: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function criarAluno() {
    if (!turmaSelecionadaId) {
      alert("Crie ou selecione uma turma primeiro.");
      return;
    }

    const name = window.prompt("Nome do aluno:");
    if (!name) return;

    const desired_characters = window.prompt(
      "Personagens desejados pelo aluno, se houver:",
      ""
    );

    const notes = window.prompt("Observações sobre o aluno:", "");

    const { error } = await supabase.from("students").insert({
      class_group_id: turmaSelecionadaId,
      name,
      desired_characters,
      notes,
    });

    if (error) {
      alert(`Erro ao criar aluno: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function editarAluno(aluno) {
    const name = window.prompt("Novo nome do aluno:", aluno.name);
    if (!name) return;

    const desired_characters = window.prompt(
      "Personagens desejados:",
      aluno.desired_characters || ""
    );

    const notes = window.prompt("Observações do aluno:", aluno.notes || "");

    const { error } = await supabase
      .from("students")
      .update({
        name,
        desired_characters,
        notes,
      })
      .eq("id", aluno.id);

    if (error) {
      alert(`Erro ao editar aluno: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function apagarAluno(aluno) {
    const confirmar = window.confirm(
      `Tem certeza que deseja apagar o aluno "${aluno.name}"?\n\nIsso apagará também as notas dele.`
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("students")
      .delete()
      .eq("id", aluno.id);

    if (error) {
      alert(`Erro ao apagar aluno: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  async function salvarAvaliacao(alunoId, formData) {
    setSalvandoAlunoId(alunoId);

    const music_score = formData.get("music_score");
    const dance_score = formData.get("dance_score");
    const acting_score = formData.get("acting_score");
    const comments = formData.get("comments");

    const payload = {
      student_id: alunoId,
      teacher_id: professorAtual.id,
      evaluator_area: professorAtual.area,
      music_score: music_score === "" ? null : Number(music_score),
      dance_score: dance_score === "" ? null : Number(dance_score),
      acting_score: acting_score === "" ? null : Number(acting_score),
      comments,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from("evaluations").upsert(payload, {
      onConflict: "student_id,teacher_id",
    });

    if (error) {
      alert(`Erro ao salvar avaliação: ${error.message}`);
      console.error(error);
      setSalvandoAlunoId(null);
      return;
    }

    await carregarDadosDaPeca();
    setSalvandoAlunoId(null);
  }

  async function apagarAvaliacao(aluno) {
    const avaliacaoExistente = pegarAvaliacaoDoProfessor(aluno.id);

    if (!avaliacaoExistente) {
      alert("Esse professor ainda não salvou nota para este aluno.");
      return;
    }

    const confirmar = window.confirm(
      `Tem certeza que deseja apagar suas notas de "${aluno.name}"?`
    );

    if (!confirmar) return;

    const { error } = await supabase
      .from("evaluations")
      .delete()
      .eq("id", avaliacaoExistente.id);

    if (error) {
      alert(`Erro ao apagar avaliação: ${error.message}`);
      console.error(error);
      return;
    }

    await carregarDadosDaPeca();
  }

  return (
    <main className="min-h-screen bg-[#080812]">
      <header className="border-b border-white/10 bg-white/[0.03] px-6 py-5">
        <div className="mx-auto max-w-7xl flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <button onClick={onVoltar} className="mb-3 text-cyan-300">
              ← Voltar
            </button>

            <h1 className="text-3xl font-black">{peca.title}</h1>

            <p className="text-slate-400">
              Acessando como {professorAtual.name} —{" "}
              {professorAtual.display_area}
            </p>

            <p className="mt-2 text-xs text-slate-500">ID da peça: {peca.id}</p>
          </div>

          <button
            onClick={carregarDadosDaPeca}
            className="rounded-2xl bg-white/10 px-5 py-3 font-bold"
          >
            Atualizar
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-6">
        <nav className="mb-8 flex flex-wrap gap-3">
          {[
            ["audicoes", "Audições"],
            ["personagens", "Personagens"],
            ["avaliacao", "Avaliação"],
            ["elenco", "Elenco"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={`rounded-2xl px-5 py-3 font-bold ${
                aba === id
                  ? "bg-cyan-300 text-slate-950"
                  : "bg-white/10 text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {erro && (
          <div className="mb-5 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-red-200">
            Erro: {erro}
          </div>
        )}

        {carregando && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
            Carregando dados da peça...
          </div>
        )}

        {!carregando && aba === "audicoes" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-black">Audições e turmas</h2>
                <p className="text-slate-400">
                  Cada audição pode ter várias turmas separadas.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={criarAudicao}
                  className="rounded-2xl bg-cyan-300 px-5 py-3 font-black text-slate-950"
                >
                  + Criar audição
                </button>

                <button
                  onClick={() => criarTurma()}
                  className="rounded-2xl bg-white px-5 py-3 font-black text-slate-950"
                >
                  + Criar turma
                </button>
              </div>
            </div>

            {audicoes.length === 0 && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
                <p className="text-slate-300">
                  Nenhuma audição cadastrada. Clique em “+ Criar audição”.
                </p>
              </div>
            )}

            <div className="space-y-5">
              {audicoes.map((audicao) => {
                const turmasDaAudicao = turmas.filter(
                  (turma) => turma.audition_id === audicao.id
                );

                return (
                  <article
                    key={audicao.id}
                    className="rounded-3xl border border-white/10 bg-white/[0.06] p-6"
                  >
                    <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-xl font-black">{audicao.title}</h3>
                        <p className="text-slate-400">
                          {turmasDaAudicao.length} turmas cadastradas
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() => setAudicaoSelecionadaId(audicao.id)}
                          className={`rounded-2xl px-4 py-2 font-bold ${
                            audicaoSelecionadaId === audicao.id
                              ? "bg-cyan-300 text-slate-950"
                              : "bg-white/10"
                          }`}
                        >
                          Selecionar
                        </button>

                        <button
                          onClick={() => criarTurma(audicao.id)}
                          className="rounded-2xl bg-white/10 px-4 py-2 font-bold"
                        >
                          + Turma nesta audição
                        </button>

                        <button
                          onClick={() => editarAudicao(audicao)}
                          className="rounded-2xl bg-white/10 px-4 py-2 font-bold"
                        >
                          Editar
                        </button>

                        <button
                          onClick={() => apagarAudicao(audicao)}
                          className="rounded-2xl bg-red-500/20 px-4 py-2 font-bold text-red-200"
                        >
                          Apagar
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {turmasDaAudicao.map((turma) => {
                        const totalAlunos = alunos.filter(
                          (aluno) => aluno.class_group_id === turma.id
                        ).length;

                        const selecionada = turmaSelecionadaId === turma.id;

                        return (
                          <div
                            key={turma.id}
                            className={`rounded-2xl p-5 ${
                              selecionada
                                ? "bg-cyan-300 text-slate-950"
                                : "bg-white/10"
                            }`}
                          >
                            <button
                              onClick={() => {
                                setAudicaoSelecionadaId(audicao.id);
                                setTurmaSelecionadaId(turma.id);
                              }}
                              className="w-full text-left"
                            >
                              <h4 className="text-lg font-black">
                                {turma.name}
                              </h4>

                              <p
                                className={
                                  selecionada
                                    ? "text-slate-800"
                                    : "text-slate-400"
                                }
                              >
                                {turma.day_label || ""} {turma.time_label || ""}
                              </p>

                              <p className="mt-3 font-bold">
                                {totalAlunos} alunos cadastrados
                              </p>
                            </button>

                            <div className="mt-4 grid grid-cols-2 gap-3">
                              <button
                                onClick={() => editarTurma(turma)}
                                className={`rounded-xl px-3 py-2 font-bold ${
                                  selecionada
                                    ? "bg-slate-950/10 text-slate-950"
                                    : "bg-white/10 text-white"
                                }`}
                              >
                                Editar
                              </button>

                              <button
                                onClick={() => apagarTurma(turma)}
                                className="rounded-xl bg-red-500/20 px-3 py-2 font-bold text-red-200"
                              >
                                Apagar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!carregando && aba === "personagens" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-black">Personagens</h2>
                <p className="text-slate-400">
                  Cadastre, edite ou apague os personagens desta peça.
                </p>
              </div>

              <button
                onClick={criarPersonagem}
                className="rounded-2xl bg-cyan-300 px-5 py-3 font-black text-slate-950"
              >
                + Criar personagem
              </button>
            </div>

            {personagens.length === 0 && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
                <p className="text-slate-300">Nenhum personagem cadastrado.</p>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {personagens.map((personagem) => (
                <article
                  key={personagem.id}
                  className="rounded-3xl border border-white/10 bg-white/[0.06] p-5"
                >
                  <p className="text-sm text-cyan-300">
                    {personagem.importance || "Personagem"}
                  </p>

                  <h3 className="text-xl font-black">{personagem.name}</h3>

                  {personagem.notes && (
                    <p className="mt-2 text-slate-400">{personagem.notes}</p>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      onClick={() => editarPersonagem(personagem)}
                      className="rounded-2xl bg-white/10 px-4 py-2 font-bold"
                    >
                      Editar
                    </button>

                    <button
                      onClick={() => apagarPersonagem(personagem)}
                      className="rounded-2xl bg-red-500/20 px-4 py-2 font-bold text-red-200"
                    >
                      Apagar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {!carregando && aba === "avaliacao" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <h2 className="text-2xl font-black">Avaliação</h2>
                <p className="text-slate-400">
                  Cada professor dá nota de música, dança e teatro para cada
                  aluno. Para editar nota, altere os campos e salve novamente.
                </p>
              </div>

              <div className="flex flex-col gap-3 md:flex-row">
                <select
                  value={audicaoSelecionadaId}
                  onChange={(event) =>
                    setAudicaoSelecionadaId(event.target.value)
                  }
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none"
                >
                  <option value="" className="text-slate-950">
                    Selecione uma audição
                  </option>

                  {audicoes.map((audicao) => (
                    <option
                      key={audicao.id}
                      value={audicao.id}
                      className="text-slate-950"
                    >
                      {audicao.title}
                    </option>
                  ))}
                </select>

                <select
                  value={turmaSelecionadaId}
                  onChange={(event) =>
                    setTurmaSelecionadaId(event.target.value)
                  }
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none"
                >
                  <option value="" className="text-slate-950">
                    Selecione uma turma
                  </option>

                  {turmasDaAudicaoSelecionada.map((turma) => (
                    <option
                      key={turma.id}
                      value={turma.id}
                      className="text-slate-950"
                    >
                      {turma.name} {turma.time_label || ""}
                    </option>
                  ))}
                </select>

                <button
                  onClick={criarAluno}
                  className="rounded-2xl bg-cyan-300 px-5 py-3 font-black text-slate-950"
                >
                  + Aluno
                </button>
              </div>
            </div>

            {alunosDaTurmaSelecionada.length === 0 && (
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6">
                <p className="text-slate-300">
                  Nenhum aluno cadastrado nessa turma.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {alunosDaTurmaSelecionada.map((aluno) => {
                const avaliacaoExistente = pegarAvaliacaoDoProfessor(aluno.id);

                return (
                  <article
                    key={aluno.id}
                    className="rounded-3xl border border-white/10 bg-white/[0.06] p-5"
                  >
                    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h3 className="text-xl font-black">{aluno.name}</h3>

                        <p className="text-slate-400">
                          {aluno.notes || "Sem observações."}
                        </p>

                        {aluno.desired_characters && (
                          <p className="mt-1 text-sm text-cyan-200">
                            Desejos: {aluno.desired_characters}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => editarAluno(aluno)}
                          className="rounded-xl bg-white/10 px-3 py-2 text-sm font-bold"
                        >
                          Editar aluno
                        </button>

                        <button
                          type="button"
                          onClick={() => apagarAvaliacao(aluno)}
                          className="rounded-xl bg-amber-500/20 px-3 py-2 text-sm font-bold text-amber-200"
                        >
                          Apagar nota
                        </button>

                        <button
                          type="button"
                          onClick={() => apagarAluno(aluno)}
                          className="rounded-xl bg-red-500/20 px-3 py-2 text-sm font-bold text-red-200"
                        >
                          Apagar aluno
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        salvarAvaliacao(
                          aluno.id,
                          new FormData(event.currentTarget)
                        );
                      }}
                    >
                      <div className="grid gap-3 md:grid-cols-3">
                        <label className="space-y-2">
                          <span className="text-sm text-slate-300">
                            Nota de Música
                          </span>

                          <input
                            name="music_score"
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            defaultValue={avaliacaoExistente?.music_score ?? ""}
                            className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none focus:border-cyan-300"
                          />
                        </label>

                        <label className="space-y-2">
                          <span className="text-sm text-slate-300">
                            Nota de Dança
                          </span>

                          <input
                            name="dance_score"
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            defaultValue={avaliacaoExistente?.dance_score ?? ""}
                            className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none focus:border-cyan-300"
                          />
                        </label>

                        <label className="space-y-2">
                          <span className="text-sm text-slate-300">
                            Nota de Teatro
                          </span>

                          <input
                            name="acting_score"
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            defaultValue={avaliacaoExistente?.acting_score ?? ""}
                            className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none focus:border-cyan-300"
                          />
                        </label>
                      </div>

                      <label className="mt-3 block space-y-2">
                        <span className="text-sm text-slate-300">
                          Comentário do professor
                        </span>

                        <textarea
                          name="comments"
                          defaultValue={avaliacaoExistente?.comments ?? ""}
                          rows="2"
                          className="w-full resize-none rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none focus:border-cyan-300"
                        />
                      </label>

                      <button
                        type="submit"
                        disabled={salvandoAlunoId === aluno.id}
                        className="mt-4 rounded-2xl bg-cyan-300 px-5 py-3 font-black text-slate-950 disabled:opacity-50"
                      >
                        {salvandoAlunoId === aluno.id
                          ? "Salvando..."
                          : "Salvar avaliação"}
                      </button>
                    </form>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {!carregando && aba === "elenco" && (
          <section>
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-2xl font-black">Elenco</h2>
                <p className="text-slate-400">
                  Arraste um aluno para um personagem. A escalação será salva no
                  Supabase.
                </p>
              </div>

              <div className="flex flex-col gap-3 md:flex-row">
                <select
                  value={audicaoSelecionadaId}
                  onChange={(event) =>
                    setAudicaoSelecionadaId(event.target.value)
                  }
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none"
                >
                  <option value="" className="text-slate-950">
                    Selecione uma audição
                  </option>

                  {audicoes.map((audicao) => (
                    <option
                      key={audicao.id}
                      value={audicao.id}
                      className="text-slate-950"
                    >
                      {audicao.title}
                    </option>
                  ))}
                </select>

                <select
                  value={turmaSelecionadaId}
                  onChange={(event) =>
                    setTurmaSelecionadaId(event.target.value)
                  }
                  className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 outline-none"
                >
                  <option value="" className="text-slate-950">
                    Selecione uma turma
                  </option>

                  {turmasDaAudicaoSelecionada.map((turma) => (
                    <option
                      key={turma.id}
                      value={turma.id}
                      className="text-slate-950"
                    >
                      {turma.name} {turma.time_label || ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <DndContext sensors={sensores} onDragEnd={aoFinalizarArraste}>
              <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
                <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5">
                  <h3 className="mb-4 text-xl font-black">
                    Alunos disponíveis
                  </h3>

                  {alunosDaTurmaSelecionada.length === 0 && (
                    <p className="text-slate-400">
                      Nenhum aluno cadastrado nessa turma.
                    </p>
                  )}

                  <div className="space-y-3">
                    {alunosDaTurmaSelecionada.map((aluno) => {
                      const medias = calcularMedias(aluno.id);
                      const jaEscalado = alunoJaEscalado(aluno.id);

                      return (
                        <AlunoArrastavel
                          key={aluno.id}
                          aluno={aluno}
                          medias={medias}
                          formatarNota={formatarNota}
                          jaEscalado={jaEscalado}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5">
                  <h3 className="mb-4 text-xl font-black">
                    Personagens da turma
                  </h3>

                  {personagens.length === 0 && (
                    <p className="text-slate-400">
                      Nenhum personagem cadastrado nessa peça.
                    </p>
                  )}

                  <div className="space-y-3">
                    {personagens.map((personagem) => {
                      const escala = pegarEscalacaoDoPersonagem(personagem.id);
                      const alunoEscalado = escala?.students;
                      const medias = alunoEscalado
                        ? calcularMedias(alunoEscalado.id)
                        : null;

                      return (
                        <PersonagemDrop
                          key={personagem.id}
                          personagem={personagem}
                          aluno={alunoEscalado}
                          medias={medias}
                          formatarNota={formatarNota}
                          onRemover={() => removerEscalacao(personagem.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </DndContext>

            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.06] p-5">
              <h3 className="mb-4 text-xl font-black">Tabela de médias</h3>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="p-3">Aluno</th>
                      <th className="p-3">Música</th>
                      <th className="p-3">Dança</th>
                      <th className="p-3">Teatro</th>
                      <th className="p-3">Geral</th>
                      <th className="p-3">Sugestão</th>
                    </tr>
                  </thead>

                  <tbody>
                    {alunosDaTurmaSelecionada.map((aluno) => {
                      const medias = calcularMedias(aluno.id);

                      return (
                        <tr key={aluno.id} className="border-t border-white/10">
                          <td className="p-3 font-bold">{aluno.name}</td>
                          <td className="p-3">{formatarNota(medias.musica)}</td>
                          <td className="p-3">{formatarNota(medias.danca)}</td>
                          <td className="p-3">{formatarNota(medias.teatro)}</td>
                          <td className="p-3 font-black text-cyan-300">
                            {formatarNota(medias.geral)}
                          </td>
                          <td className="p-3 text-cyan-200">
                            {gerarSugestao(aluno.id)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.06] p-5">
              <h3 className="mb-4 text-xl font-black">
                Notas completas por aluno
              </h3>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {alunosDaTurmaSelecionada.map((aluno) => {
                  const avaliacoesDoAluno = pegarAvaliacoesDoAluno(aluno.id);

                  return (
                    <article
                      key={aluno.id}
                      className="rounded-2xl bg-white/10 p-4"
                    >
                      <h4 className="mb-3 font-black">{aluno.name}</h4>

                      {avaliacoesDoAluno.length === 0 && (
                        <p className="text-sm text-slate-400">
                          Sem avaliações ainda.
                        </p>
                      )}

                      <div className="space-y-3">
                        {avaliacoesDoAluno.map((avaliacao) => (
                          <div
                            key={avaliacao.id}
                            className="rounded-xl bg-black/20 p-3"
                          >
                            <p className="text-sm font-bold text-cyan-200">
                              {avaliacao.teachers?.display_area || "Professor"}
                            </p>

                            <p className="text-sm text-slate-300">
                              Música: {formatarNota(avaliacao.music_score)} ·
                              Dança: {formatarNota(avaliacao.dance_score)} ·
                              Teatro: {formatarNota(avaliacao.acting_score)}
                            </p>

                            {avaliacao.comments && (
                              <p className="mt-1 text-xs text-slate-400">
                                {avaliacao.comments}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

function AlunoArrastavel({ aluno, medias, formatarNota, jaEscalado }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `aluno-${aluno.id}`,
      data: {
        alunoId: aluno.id,
      },
    });

  const style = {
    transform: CSS.Translate.toString(transform),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`touch-none rounded-2xl border p-4 shadow-lg transition ${
        isDragging
          ? "z-50 scale-[1.02] border-cyan-300 bg-cyan-300 text-slate-950"
          : jaEscalado
          ? "border-white/10 bg-white/5 opacity-60"
          : "border-white/10 bg-white/10"
      }`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-black">{aluno.name}</p>

          {aluno.desired_characters && (
            <p className="mt-1 text-xs opacity-80">
              Desejos: {aluno.desired_characters}
            </p>
          )}

          {jaEscalado && (
            <p className="mt-2 text-xs font-bold text-amber-200">
              Já está em algum personagem
            </p>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="rounded-xl bg-black/20 px-2 py-1">
            <p className="opacity-70">Mús.</p>
            <p className="font-black">{formatarNota(medias.musica)}</p>
          </div>

          <div className="rounded-xl bg-black/20 px-2 py-1">
            <p className="opacity-70">Dan.</p>
            <p className="font-black">{formatarNota(medias.danca)}</p>
          </div>

          <div className="rounded-xl bg-black/20 px-2 py-1">
            <p className="opacity-70">Tea.</p>
            <p className="font-black">{formatarNota(medias.teatro)}</p>
          </div>

          <div className="rounded-xl bg-black/20 px-2 py-1">
            <p className="opacity-70">Geral</p>
            <p className="font-black">{formatarNota(medias.geral)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PersonagemDrop({
  personagem,
  aluno,
  medias,
  formatarNota,
  onRemover,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `personagem-${personagem.id}`,
    data: {
      personagemId: personagem.id,
    },
  });

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border border-dashed p-4 transition ${
        isOver
          ? "border-cyan-300 bg-cyan-300/20"
          : "border-white/20 bg-white/5"
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-cyan-300">
            {personagem.importance || "Personagem"}
          </p>
          <h4 className="text-lg font-black">{personagem.name}</h4>
        </div>

        {aluno && (
          <button
            type="button"
            onClick={onRemover}
            className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-bold text-red-200"
          >
            Remover
          </button>
        )}
      </div>

      {!aluno && (
        <div className="rounded-xl bg-black/20 p-4 text-sm text-slate-400">
          Arraste um aluno para cá
        </div>
      )}

      {aluno && (
        <div className="rounded-xl bg-white/10 p-4">
          <p className="font-black text-white">{aluno.name}</p>

          {aluno.desired_characters && (
            <p className="mt-1 text-xs text-slate-300">
              Desejos: {aluno.desired_characters}
            </p>
          )}

          <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
            <div className="rounded-xl bg-black/20 px-2 py-2">
              <p className="text-slate-400">Mús.</p>
              <p className="font-black">{formatarNota(medias?.musica)}</p>
            </div>

            <div className="rounded-xl bg-black/20 px-2 py-2">
              <p className="text-slate-400">Dan.</p>
              <p className="font-black">{formatarNota(medias?.danca)}</p>
            </div>

            <div className="rounded-xl bg-black/20 px-2 py-2">
              <p className="text-slate-400">Tea.</p>
              <p className="font-black">{formatarNota(medias?.teatro)}</p>
            </div>

            <div className="rounded-xl bg-black/20 px-2 py-2">
              <p className="text-slate-400">Geral</p>
              <p className="font-black text-cyan-300">
                {formatarNota(medias?.geral)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}