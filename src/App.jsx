import { useState } from "react";
import LoginProfessor from "./pages/LoginProfessor";
import Dashboard from "./pages/Dashboard";
import PecaDetalhe from "./pages/PecaDetalhe";

export default function App() {
  const [professorAtual, setProfessorAtual] = useState(null);
  const [pecaAtual, setPecaAtual] = useState(null);

  if (!professorAtual) {
    return <LoginProfessor onSelecionarProfessor={setProfessorAtual} />;
  }

  if (pecaAtual) {
    return (
      <PecaDetalhe
        peca={pecaAtual}
        professorAtual={professorAtual}
        onVoltar={() => setPecaAtual(null)}
      />
    );
  }

  return (
    <Dashboard
      professorAtual={professorAtual}
      onSair={() => {
        setProfessorAtual(null);
        setPecaAtual(null);
      }}
      onAbrirPeca={setPecaAtual}
    />
  );
}