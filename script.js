const socket = io();

let nomeJogador = "";
let salaAtual = "";
let souHerbie = false;
let possoAcusar = false;
let jaAcusou = false;

function entrarSala() {
  nomeJogador = document.getElementById("playerName").value.trim();
  const sala = document.getElementById("salaInput").value.trim().toUpperCase();
  const senha = document.getElementById("senhaSala").value.trim();

  if (!nomeJogador || !sala) {
    alert("Preencha o nome e a sala.");
    return;
  }

  socket.emit("entrar-sala", { nomeJogador, sala, senha });
}

socket.on("sala-aceita", (sala) => {
  salaAtual = sala;
  document.getElementById("sala-atual").innerText = `Sala ${sala}`;
  document.getElementById("jogo").classList.remove("hidden");
});

socket.on("sala-recusada", () => {
  alert("Senha incorreta para a sala.");
});

socket.on("atualizar-jogadores", (jogadores) => {
  const div = document.getElementById("jogadores");
  div.innerHTML = "<h3>Jogadores:</h3><ul>" +
    jogadores.map(j => `<li>${j}</li>`).join("") + "</ul>";
});

function startGame() {
  socket.emit("iniciar-jogo", salaAtual);
}

socket.on("voce-e-herbie", (nomeHerbie) => {
  souHerbie = nomeHerbie === nomeJogador;
  log(souHerbie
    ? "🤖 Você é Herbie! Sua resposta será enviada automaticamente (mentira sutil)."
    : `👤 Herbie é outro jogador. Prepare-se para responder manualmente.`);
});

socket.on("nova-pergunta", ({ pergunta, rodada, total }) => {
  log(`📚 Pergunta ${rodada}/${total}: ${pergunta}`);

  // Mostra campo para resposta só se NÃO for Herbie
  const divResposta = document.getElementById("resposta-div");
  if (!souHerbie) {
    divResposta.classList.remove("hidden");
    document.getElementById("respostaInput").value = "";
  } else {
    divResposta.classList.add("hidden");
  }
});

function enviarResposta() {
  const resposta = document.getElementById("respostaInput").value.trim();
  if (!resposta) {
    alert("Digite sua resposta antes de enviar!");
    return;
  }
  socket.emit("responder", { sala: salaAtual, jogador: nomeJogador, resposta });
  log(`Você respondeu: ${resposta}`);
  document.getElementById("resposta-div").classList.add("hidden");
}

socket.on("fim-rodada", ({ respostas, respostaCerta }) => {
  log("⏰ Tempo esgotado! Respostas finais:");
  respostas.forEach(({ jogador, resposta }) => {
    log(`💬 ${jogador}: ${resposta}`);
  });
  log(`✅ Resposta certa: ${respostaCerta}`);

  // Reset acusar
  possoAcusar = false;
  jaAcusou = false;
  document.getElementById("acusar").classList.add("hidden");
  document.getElementById("lista-acusacoes").innerHTML = "";
});

socket.on("permite-acusar", (jogadores) => {
  if (!jogadores.includes(nomeJogador)) return; // só quem pode acusar vê o botão

  possoAcusar = true;
  document.getElementById("acusar").classList.remove("hidden");
  const lista = document.getElementById("lista-acusacoes");
  lista.innerHTML = "";

  jogadores.forEach(j => {
    if (j !== nomeJogador) {
      const btn = document.createElement("button");
      btn.innerText = j;
      btn.onclick = () => {
        if (jaAcusou) {
          alert("Você só pode acusar uma vez.");
          return;
        }
        socket.emit("acusar-herbie", { acusador: nomeJogador, suspeito: j, sala: salaAtual });
        log(`Você acusou ${j} de ser Herbie.`);
        jaAcusou = true;
        document.getElementById("acusar").classList.add("hidden");
      };
      lista.appendChild(btn);
    }
  });
});

socket.on("fim-do-jogo", ({ herbie, acertadores, ranking, herbieGanhou, motivo }) => {
  log(`🏁 O jogo terminou! Herbie era: ${herbie}`);
  if (herbieGanhou) {
    log(`🤖 Herbie venceu! ${motivo || ""}`);
  } else {
    if (acertadores.length > 0) {
      log(`🎯 Acertaram: ${acertadores.join(", ")}`);
    } else {
      log(`❌ Ninguém acertou. Herbie venceu!`);
    }
  }

  const tabela = document.getElementById("tabela-final");
  tabela.classList.remove("hidden");
  tabela.innerHTML = "<h3>Ranking:</h3><ul>" +
    ranking.map(p => `<li>${p.nome}: ${p.acertos} acertos</li>`).join("") + "</ul>";
});

// Função para mostrar mensagens no chat
function log(msg) {
  const div = document.getElementById("chat-log");
  div.innerHTML += `<p>${msg}</p>`;
  div.scrollTop = div.scrollHeight;
}
