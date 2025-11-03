const chatBox = document.getElementById('chat-box');
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');

// Elemento para a animação de "pensando" (DEVE existir no index.html com display: none)
const thinkingDots = document.getElementById('thinking-dots');

let history = [];

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userMessage = input.value.trim(); // Garante que a mensagem não é só espaços

    if (userMessage === '') return; // Não envia mensagens vazias

    // 1. Adiciona a mensagem do usuário
    appendMessage('user', userMessage); 
    input.value = '';

    // 2. MOSTRA a animação de "pensando" e rola a tela
    mostrarThinkingDots(); 

    try {
        // 3. Faz a requisição para a IA
        const response = await fetch('https://chatbott-4bv4.onrender.com/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMessage, history: history })
        });

        const data = await response.json();
        
        // 4. ESCONDE a animação e adiciona a resposta do bot
        esconderThinkingDots();
        appendMessage('bot', data.response);
        
        history = data.history;

        // 👉 Salvar no MongoDB
        salvarHistorico(userMessage, data.response);

    } catch (error) {
        // Em caso de erro, esconde a animação e notifica o usuário
        esconderThinkingDots();
        appendMessage('bot', '🤖 Desculpe, não consegui me conectar. Tente novamente.');
        console.error('Erro na chamada da API:', error);
    }
});


/**
 * Adiciona uma nova mensagem à caixa de chat e aplica o estilo
 * dependendo do remetente, usando a nova estrutura de botões sofisticada.
 */
function appendMessage(sender, text) {
    const chatBox = document.getElementById('chat-box');
    
    // Remove os pontinhos caso ainda estejam na tela
    if (thinkingDots && thinkingDots.parentNode) {
        thinkingDots.parentNode.removeChild(thinkingDots);
    }
    
    const divMensagem = document.createElement('div');
    
    // Adiciona a classe para estilizar a mensagem (usuario ou bot)
    if (sender === 'user') {
        divMensagem.className = 'mensagem-usuario';
    } else {
        divMensagem.className = 'mensagem-bot';
    }
    
    // Adiciona o texto da mensagem
    divMensagem.innerHTML = `<p>${text}</p>`;

    // Se for uma mensagem do bot, adicione os botões de ação (Versão com Font Awesome)
    if (sender === 'bot') {
        const divAcoes = document.createElement('div');
        divAcoes.className = 'botoes-acao';
        divAcoes.innerHTML = `
            <button class="botao-curtir" title="Curtir a resposta"><i class="fas fa-thumbs-up"></i></button>
            <button class="botao-descurtir" title="Descurtir a resposta"><i class="fas fa-thumbs-down"></i></button>
            <button class="botao-copiar" title="Copiar a resposta"><i class="fas fa-copy"></i></button>
        `;
        divMensagem.appendChild(divAcoes);

        // Adiciona os event listeners aos botões
        const botoes = divAcoes.querySelectorAll('button');
        botoes.forEach(botao => {
            botao.addEventListener('click', () => {
                const tipo = botao.className.replace('botao-', '');
                lidarComAcao(tipo, text);
            });
        });
    }
    
    chatBox.appendChild(divMensagem);
    chatBox.scrollTop = chatBox.scrollHeight;
}

/**
 * Funções para controlar o Thinking Dots (animação de carregamento)
 */
function mostrarThinkingDots() {
    if (!thinkingDots) return;
    
    // Adiciona o elemento à caixa de chat e o torna visível
    chatBox.appendChild(thinkingDots);
    thinkingDots.style.display = 'flex';
    
    // Rola para o fim para exibir a animação
    chatBox.scrollTop = chatBox.scrollHeight;
}

function esconderThinkingDots() {
    if (!thinkingDots) return;
    
    // Esconde o elemento (ele será removido pelo appendMessage antes de adicionar a resposta real)
    thinkingDots.style.display = 'none';
}


// Nova função para lidar com as ações dos botões (sem alterações)
function lidarComAcao(tipo, texto) {
    if (tipo === 'curtir') {
        alert('Você curtiu a resposta!');
        // Aqui você pode enviar uma requisição para o seu backend
        // para registrar o feedback positivo.
    } else if (tipo === 'descurtir') {
        alert('Você descurtiu a resposta.');
        // Aqui você pode enviar uma requisição para o seu backend
        // para registrar o feedback negativo.
    } else if (tipo === 'copiar') {
        navigator.clipboard.writeText(texto).then(() => {
            alert('Mensagem copiada!');
        }).catch(err => {
            console.error('Erro ao copiar a mensagem: ', err);
            alert('Falha ao copiar.');
        });
    }
}

// Funções de Histórico e Admin (mantidas)
async function salvarHistorico(userMessage, botMessage) {
  await fetch("/api/chat/salvar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userMessage, botMessage })
  });
}

const adminButton = document.getElementById('admin-button');

adminButton.addEventListener('click', () => {
    // Redireciona o navegador para a página de administração
    window.location.href = './public/modelo/admin.html';
});

// Funções de carregamento de histórico (mantidas)
async function carregarHistoricoSessoes() {
    const listaSessoesEl = document.getElementById('lista-sessoes');
    const backendUrl = 'http://localhost:3000/api/chat/historicos'; // Mantenha ou atualize esta URL

    try {
        const response = await fetch(backendUrl);
        if (!response.ok) {
            throw new Error('A resposta da rede não foi bem-sucedida.');
        }
        const sessoes = await response.json();

        listaSessoesEl.innerHTML = '';

        if (sessoes.length === 0) {
            listaSessoesEl.innerHTML = '<li>Nenhum histórico de conversa encontrado.</li>';
            return;
        }

        sessoes.forEach(sessao => {
            const li = document.createElement('li');
            const dataFormatada = new Date(sessao.startTime).toLocaleString('pt-BR');
            
            li.textContent = `Conversa de ${dataFormatada}`;
            li.style.cursor = 'pointer';
            li.title = 'Clique para ver os detalhes';

            li.addEventListener('click', () => {
                exibirConversaDetalhada(sessao.messages);
            });

            listaSessoesEl.appendChild(li);
        });

    } catch (error) {
        console.error('Falha ao carregar o histórico de conversas:', error);
        listaSessoesEl.innerHTML = '<li>Erro ao carregar o histórico. Verifique o console para mais detalhes.</li>';
    }
}

function exibirConversaDetalhada(mensagens) {
    const detalheContainerEl = document.getElementById('visualizacao-conversa-detalhada');
    detalheContainerEl.innerHTML = '';

    if (!mensagens || mensagens.length === 0) {
        detalheContainerEl.innerHTML = '<p>Esta sessão não possui mensagens.</p>';
        return;
    }

    mensagens.forEach(msg => {
        const p = document.createElement('p');
        
        if (msg.author === 'user') {
            p.className = 'mensagem-usuario';
            p.textContent = `Você: ${msg.content}`;
        } else {
            p.className = 'mensagem-bot';
            p.textContent = `TopizioBot: ${msg.content}`;
        }

        detalheContainerEl.appendChild(p);
    });
}