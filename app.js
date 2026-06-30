// ==========================================
// 1. ESTADO GLOBAL DA APLICATIVO
// ==========================================
let listaVeiculos = JSON.parse(localStorage.getItem('myself_mechanic_veiculos')) || [];
let veiculoAtivoIndex = null;

// ELEMENTOS DA TELA DIRETOS DO HTML
const telaDashboard = document.getElementById('tela-dashboard');
const telaDetalhes = document.getElementById('tela-detalhes-veiculo');
const listaVeiculosDiv = document.getElementById('lista-veiculos');
const containerManutencoes = document.getElementById('container-manutencoes');

// INPUTS DE DETALHES (TELA 2)
const txtVeiculoAtivo = document.getElementById('nome-veiculo-ativo');
const checkIpva = document.getElementById('ipva-pago');
const txtIpva = document.getElementById('txt-ipva');

// ==========================================
// 2. INICIALIZAÇÃO E EVENTOS
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    renderizarDashboard();
    configurarEventos();
});

function configurarEventos() {
    // Botão Adicionar Veículo
    document.getElementById('btn-cadastrar-veiculo').addEventListener('click', cadastrarVeiculo);
    
    // Botão Voltar para o Dashboard
    document.getElementById('btn-voltar-dashboard').addEventListener('click', () => {
        telaDetalhes.classList.add('hidden');
        telaDashboard.classList.remove('hidden');
        renderizarDashboard(); // Recarrega para atualizar os alertas ⚠️
    });

    // Botão Salvar Dados do Veículo
    document.getElementById('btn-salvar-dados').addEventListener('click', salvarDadosVeiculoAtivo);

    // Botão Excluir Veículo
    document.getElementById('btn-excluir-veiculo').addEventListener('click', excluirVeiculoAtivo);

    // Mudar texto do IPVA dinamicamente ao clicar no checkbox
    checkIpva.addEventListener('change', () => {
        txtIpva.textContent = checkIpva.checked ? "Pago" : "Pendente";
        txtIpva.style.color = checkIpva.checked ? "#2e7d32" : "#ffb300";
    });
}

// ==========================================
// 3. LÓGICA DA TELA 1: DASHBOARD
// ==========================================
function renderizarDashboard() {
    listaVeiculosDiv.innerHTML = '';
    
    if (listaVeiculos.length === 0) {
        listaVeiculosDiv.innerHTML = `<p style="grid-column: span 2; text-align:center; color:#b0bec5;">Nenhum veículo cadastrado. Adicione um acima!</p>`;
        return;
    }

    listaVeiculos.forEach((veiculo, index) => {
        const card = document.createElement('div');
        card.className = 'card-veiculo';
        
        // Verifica se há alguma manutenção vencida para mostrar o ⚠️
        const temAlerta = checarVencimentos(veiculo);
        
        card.innerHTML = `
            <div class="alerta-vencimento" style="display: ${temAlerta ? 'block' : 'none'}">⚠️ ALERTA</div>
            <h3>🚗 ${veiculo.nome}</h3>
            <p style="font-size: 13px; color: #b0bec5; margin: 5px 0;">IPVA: ${veiculo.ipva?.pago ? '✅ Pago' : '❌ Pendente'}</p>
            <p style="font-size: 11px; color: #888;">Clique para gerenciar</p>
        `;
        
        card.addEventListener('click', () => abrirPainelVeiculo(index));
        listaVeiculosDiv.appendChild(card);
    });
}

function cadastrarVeiculo() {
    const nome = document.getElementById('novo-carro').value.trim();
    if (!nome) return alert('Digite o nome do veículo!');

    const combustivel = document.getElementById('tipo-combustivel').value;
    const motorizacao = document.getElementById('tipo-motor').value;
    const aspiracao = document.getElementById('tipo-aspiracao').value;
    const sincronismo = document.getElementById('tipo-sincronismo').value;
    const valvulas = document.getElementById('tipo-valvulas').value;
    const cambio = document.getElementById('tipo-cambio').value;
    const tracao = document.getElementById('tipo-tracao').value;
    const direcao = document.getElementById("tipo-direcao").value;
    
    // 📅 Captura o ano do veículo digitado no HTML (se vazio, assume o ano atual)
    const ano = parseInt(document.getElementById('ano-veiculo').value) || new Date().getFullYear();

    let manutencoesCustomizadas = [];

    // 🏍️ CONFIGURAÇÃO DE ITENS PADRÃO PARA CADASTRO DE MOTO
    if (combustivel === 'moto_flex' || motorizacao.startsWith('moto_')) {
        
        // 💡 REGRA DO ANO: Se a moto for de baixa cilindrada E antiga (antes de 2009 - Carburada), 
        // o óleo contamina mais rápido, baixando o prazo padrão de 3 para 2 meses!
        let prazoOleo = (motorizacao === 'moto_baixa') ? (ano < 2009 ? 2 : 3) : 6;
        
        manutencoesCustomizadas.push({ item: "Óleo do Motor (Moto)", prazoMeses: prazoOleo, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Filtro de Ar", prazoMeses: 12, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Vela de Ignição da Moto", prazoMeses: 12, ultimaData: "", proximaData: "" });
        
        // As duas manutenções do kit de transmissão:
        manutencoesCustomizadas.push({ item: "Kit Transmissão: Ajuste e Lubrificação da Corrente", prazoMeses: 1, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Kit Transmissão: Substituição Completa (Corrente, Coroa e Pinhão)", prazoMeses: 12, ultimaData: "", proximaData: "" });

        manutencoesCustomizadas.push({ item: "Fluidos e Retentores da Suspensão Dianteira (Bengala)", prazoMeses: 24, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Pastilhas / Lonas de Freio", prazoMeses: 12, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Substituição do Fluido de Freio", prazoMeses: 24, ultimaData: "", proximaData: "" });
    } 
    // 🚗 SE FOR CARRO
    else {
        // 1. REGRAS DE MOTOR (Óleo e Filtros)
        if (combustivel !== 'eletrico') {
            let prazoOleo = (aspiracao === 'turbo' || motorizacao === '1.0') ? 6 : 12;
            manutencoesCustomizadas.push({ item: "Óleo do Motor e Filtro de Óleo", prazoMeses: prazoOleo, ultimaData: "", proximaData: "" });
            manutencoesCustomizadas.push({ item: "Filtro de Ar do Motor", prazoMeses: 12, ultimaData: "", proximaData: "" });
            manutencoesCustomizadas.push({ item: "Filtro de Combustível", prazoMeses: 12, ultimaData: "", proximaData: "" });

            // 2. REGRAS DE VELAS
            if (combustivel === 'flex') {
                let prazoVelas = (aspiracao === 'turbo') ? 36 : 18;
                manutencoesCustomizadas.push({ item: `Velas de Ignição (${aspiracao === 'turbo' ? 'Iridium/Platina' : 'Comum'})`, prazoMeses: prazoVelas, ultimaData: "", proximaData: "" });
            } else if (combustivel === 'diesel') {
                manutencoesCustomizadas.push({ item: "Filtro Sedimentador de Água (Combustível Diesel)", prazoMeses: 6, ultimaData: "", proximaData: "" });
                manutencoesCustomizadas.push({ item: "Inspeção do Sistema de Injeção Common Rail e Velas Aquecedoras", prazoMeses: 24, ultimaData: "", proximaData: "" });
            }

            // 3. REGRAS DE SINCRONISMO (Correia vs Corrente)
            if (sincronismo === 'correia') {
                let prazoCorreia = (valvulas === '16v' || aspiracao === 'turbo') ? 36 : 48;
                manutencoesCustomizadas.push({ item: "Kit de Correia Dentada e Tensores", prazoMeses: prazoCorreia, ultimaData: "", proximaData: "" });
            } else {
                manutencoesCustomizadas.push({ item: "Inspeção e tensionadores da Corrente de Sincronismo", prazoMeses: 60, ultimaData: "", proximaData: "" });
            }
        } else {
            manutencoesCustomizadas.push({ item: "Fluido de Arrefecimento da Bateria de Alta Tensão", prazoMeses: 36, ultimaData: "", proximaData: "" });
            manutencoesCustomizadas.push({ item: "Inspeção de Cabos de Alta Tensão e Conectores", prazoMeses: 12, ultimaData: "", proximaData: "" });
        }

        // 4. REGRAS DE TRANSMISSÃO E DIREÇÃO
        if (cambio === 'automatico') {
            manutencoesCustomizadas.push({ item: "Troca do Fluido de Câmbio Automático / CVT / DCT", prazoMeses: 40, ultimaData: "", proximaData: "" });
        } else {
            manutencoesCustomizadas.push({ item: "Inspeção do Nível do Fluido da Caixa de Marchas Manual", prazoMeses: 24, ultimaData: "", proximaData: "" });
        }

        if (tracao === '4x4') {
            manutencoesCustomizadas.push({ item: "Óleo do Diferencial (Dianteiro/Traseiro) e Caixa de Transferência", prazoMeses: 24, ultimaData: "", proximaData: "" });
        }

        if (direcao === 'hidraulica') {
            manutencoesCustomizadas.push({ item: "Fluido da Direção Hidráulica", prazoMeses: 24, ultimaData: "", proximaData: "" });
        }

        // 5. ITENS UNIVERSAIS DE CARRO
        manutencoesCustomizadas.push({ item: "Filtro do Ar Condicionado (Cabine)", prazoMeses: 12, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Substituição do Fluido de Freio (DOT 4/5.1)", prazoMeses: 24, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Pastilhas e Discos de Freio", prazoMeses: 18, ultimaData: "", proximaData: "" });
        manutencoesCustomizadas.push({ item: "Líquido de Arrefecimento do Radiador (Aditivo)", prazoMeses: 24, ultimaData: "", proximaData: "" });
    }

    // Identificador visual do tipo de veículo no nome do card
    let tipoTexto = (combustivel === 'moto_flex') ? "MOTO" : "CARRO";
    
    // 🛞 OBJETO ATUALIZADO
    const novoVeiculo = {
        nome: `${nome} [${tipoTexto}]`,
        ano: ano,
        ipva: { pago: false },
        motorizacao: motorizacao,
        combustivel: combustivel,
        pneus: { 
            durabilidadeEstimada: 10000, 
            ultimaTrocaDianteiro: '', 
            ultimaTrocaTraseiro: '' 
        },
        manutencoes: manutencoesCustomizadas
    };

    listaVeiculos.push(novoVeiculo);
    localStorage.setItem('myself_mechanic_veiculos', JSON.stringify(listaVeiculos));
    
    // Limpa os campos após o cadastro
    document.getElementById('novo-carro').value = '';
    if (document.getElementById('ano-veiculo')) document.getElementById('ano-veiculo').value = '';
    
    renderizarDashboard();
}

function checarVencimentos(veiculo) {
    if (!veiculo.manutencoes || veiculo.manutencoes.length === 0) return false;
    const hoje = new Date();
    
    for (let man of veiculo.manutencoes) {
        if (man.proximaData) {
            const dataPrazo = new Date(man.proximaData);
            const diferencaDias = (dataPrazo - hoje) / (1000 * 60 * 60 * 24);
            if (diferencaDias <= 15) return true; // Alerta ativo se vence em menos de 15 dias!
        }
    }
    return false;
}

// ==========================================
// 4. LÓGICA DA TELA 2: DETALHES DO VEÍCULO
// ==========================================
function abrirPainelVeiculo(index) {
    veiculoAtivoIndex = index;
    const veiculo = listaVeiculos[index];

    telaDashboard.classList.add('hidden');
    telaDetalhes.classList.remove('hidden');

    txtVeiculoAtivo.textContent = `Gerenciando: ${veiculo.nome}`;
    checkIpva.checked = veiculo.ipva?.pago || false;
    txtIpva.textContent = checkIpva.checked ? "Pago" : "Pendente";
    txtIpva.style.color = checkIpva.checked ? "#2e7d32" : "#ffb300";
    
    // 🛞 AJUSTE INTELIGENTE E MECÂNICO DO PAINEL DE PNEUS
    const blocoPneus = document.querySelector('.bloco-extra:nth-of-type(2)'); 
    const dadosPneus = veiculo.pneus || { durabilidadeEstimada: 10000, ultimaTrocaDianteiro: '', ultimaTrocaTraseiro: '' };
    
    // 📊 LÓGICA DE RODÍZIO PERSONALIZADA POR DURABILIDADE
    let kmInspecaoRodizio = 7000; // Padrão inicial
    const durabilidade = dadosPneus.durabilidadeEstimada || 10000;

    if (durabilidade <= 40000) {
        kmInspecaoRodizio = 7000;
    } else if (durabilidade <= 60000) {
        kmInspecaoRodizio = 10000;
    } else { // Para 70.000km ou mais
        kmInspecaoRodizio = 15000;
    }
    
    const ehMoto = veiculo.nome.includes('[MOTO]') || veiculo.combustivel?.includes('moto');

    if (ehMoto) {
        // Layout para MOTO (Aviso de Inspeção TWI baseado na metade da vida útil)
        const kmInspecaoMoto = Math.round(durabilidade / 2);
        blocoPneus.innerHTML = `
            <label style="font-weight: bold; font-size: 16px; display: block; margin-bottom: 5px;">🛞 Manutenção de Pneus (Moto):</label>
            
            <label style="color: #b0bec5; font-size: 13px;">Ano do Veículo:</label>
            <input type="number" id="ano-veiculo" value="${veiculo.ano || new Date().getFullYear()}" style="width: 100%; padding: 6px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; border-radius: 4px;">
            
            <label style="color: #b0bec5; font-size: 13px;">Durabilidade estimada do pneu instalado (em KM):</label>
            <input type="number" id="pneus-durabilidade" value="${durabilidade}" style="width: 100%; padding: 6px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; border-radius: 4px;">
            
            <p style="background-color: #e65100; color: #fff; padding: 8px; border-radius: 4px; font-size: 13px; margin-bottom: 12px; line-height: 1.4;">
                🔍 <strong>Aviso de Segurança:</strong> Ao atingir <strong>${kmInspecaoMoto} km</strong>, faça uma inspeção visual criteriosa do indicador TWI nos sulcos! Moto não realiza rodízio.
            </p>

            <label style="color: #b0bec5; font-size: 14px;">Data da Troca do Pneu Dianteiro:</label>
            <input type="date" id="pneus-troca" value="${dadosPneus.ultimaTrocaDianteiro || dadosPneus.ultimaTroca || ''}">
            
            <label style="color: #b0bec5; font-size: 14px;">Data da Troca do Pneu Traseiro:</label>
            <input type="date" id="pneus-rodizio" value="${dadosPneus.ultimaTrocaTraseiro || dadosPneus.ultimoRodizio || ''}">
        `;
    } else {
        // Layout para CARRO (Sugestão de Rodízio usando a tabela inteligente)
        blocoPneus.innerHTML = `
            <label style="font-weight: bold; font-size: 16px; display: block; margin-bottom: 5px;">🛞 Manutenção de Pneus (Carro):</label>
            
            <label style="color: #b0bec5; font-size: 13px;">Ano do Veículo:</label>
            <input type="number" id="ano-veiculo" value="${veiculo.ano || new Date().getFullYear()}" style="width: 100%; padding: 6px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; border-radius: 4px;">
            
            <label style="color: #b0bec5; font-size: 13px;">Durabilidade estimada do pneu instalado (em KM):</label>
            <input type="number" id="pneus-durabilidade" value="${durabilidade}" style="width: 100%; padding: 6px; margin-bottom: 10px; background: #222; color: #fff; border: 1px solid #444; border-radius: 4px;">
            
            <p style="background-color: #1a237e; color: #fff; padding: 8px; border-radius: 4px; font-size: 13px; margin-bottom: 12px; line-height: 1.4;">
                🔄 <strong>Sugestão de Rodízio:</strong> Realize a inversão dos eixos a cada <strong>${kmInspecaoRodizio} km</strong> para equalizar o desgaste natural desse tipo de pneu.
            </p>

            <label style="color: #b0bec5; font-size: 14px;">Data da Última Troca:</label>
            <input type="date" id="pneus-troca" value="${dadosPneus.ultimaTrocaDianteiro || dadosPneus.ultimaTroca || ''}">
            
            <label style="color: #b0bec5; font-size: 14px;">Data do Último Rodízio:</label>
            <input type="date" id="pneus-rodizio" value="${dadosPneus.ultimaTrocaTraseiro || dadosPneus.ultimoRodizio || ''}">
        `;
    }

    renderizarCardsManutencao(veiculo);
}

function renderizarCardsManutencao(veiculo) {
    containerManutencoes.innerHTML = '';

    veiculo.manutencoes.forEach((man, i) => {
        const card = document.createElement('div');
        card.className = 'card';
        
        let dataFormatada = "Não calculada";
        if (man.proximaData) {
            const d = new Date(man.proximaData);
            dataFormatada = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
        }

        let complementoDesgaste = "";
        const itemNome = man.item.toLowerCase();

        if (itemNome.includes("óleo do motor")) {
            const nomeMinusculo = veiculo.nome.toLowerCase();
            const ehBaixaCilindrada = (veiculo.motorizacao === 'moto_baixa') || 
                                      nomeMinusculo.includes('baixa') ||
                                      nomeMinusculo.includes('125') || 
                                      nomeMinusculo.includes('150') || 
                                      nomeMinusculo.includes('160') || 
                                      nomeMinusculo.includes('190') || 
                                      nomeMinusculo.includes('250') || 
                                      nomeMinusculo.includes('300');

            if (ehBaixaCilindrada) {
                complementoDesgaste = "ou a cada 2.400 km (antecipar para 1.200 km em uso severo/trânsito)";
            } else {
                complementoDesgaste = "ou a cada 4.000 km (antecipar para 2.000 km em uso severo/trânsito)";
            }
        } else if (itemNome.includes("lubrificação da corrente")) {
            complementoDesgaste = "ou a cada 400 km rodados / após chuvas fortes";
        } else if (itemNome.includes("substituição completa") || itemNome.includes("kit transmissão") || itemNome.includes("relação")) {
            complementoDesgaste = "ou a cada 12.000 km (conforme o desgaste visual dos dentes da coroa/pinhão)";
        } else if (itemNome.includes("filtro de ar")) {
            complementoDesgaste = "ou a cada 8.000 km (antecipar se rodar em estradas de terra)";
        } else if (itemNome.includes("vela de ignição")) {
            complementoDesgaste = "ou a cada 8.000 km";
        } else if (itemNome.includes("pastilhas")) {
            complementoDesgaste = "ou sempre que a espessura da pastilha atingir o limite mínimo (inspeção visual)";
        } else if (itemNome.includes("correia dentada")) {
            complementoDesgaste = "ou a cada 32.000 km";
        } else {
            complementoDesgaste = "ou conforme desgaste verificado em revisão";
        }

        card.innerHTML = `
            <h3>⚙️ ${man.item}</h3>
            <label>Última revisão efetuada em:</label>
            <input type="date" class="input-manutencao" data-index="${i}" value="${man.ultimaData || ''}">
            <p class="status">⚠️ Próxima revisão estimada: <strong>${dataFormatada}</strong> (A cada ${man.prazoMeses} meses ${complementoDesgaste})</p>
        `;
        containerManutencoes.appendChild(card);
    });

    // Botão de salvar no fim da lista de cartões
    const btnSalvar = document.createElement('button');
    btnSalvar.textContent = "💾 Salvar Datas de Manutenção";
    btnSalvar.style.cssText = "background-color: #0288d1; color: white; padding: 12px; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; width: 100%; margin-top: 20px; font-size: 16px;";
    btnSalvar.onclick = salvarTodasDatas;
    containerManutencoes.appendChild(btnSalvar);
}

function salvarTodasDatas() {
    const veiculo = listaVeiculos[veiculoAtivoIndex];
    const inputs = document.querySelectorAll('.input-manutencao');

    inputs.forEach(input => {
        const idx = parseInt(input.getAttribute('data-index'));
        const novaData = input.value;

        veiculo.manutencoes[idx].ultimaData = novaData;

        if (novaData) {
            const dataBase = new Date(novaData);
            dataBase.setUTCMonth(dataBase.getUTCMonth() + veiculo.manutencoes[idx].prazoMeses);
            veiculo.manutencoes[idx].proximaData = dataBase.toISOString().split('T')[0];
        } else {
            veiculo.manutencoes[idx].proximaData = "";
        }
    });

    // Captura também os dados informados do bloco dinâmico de pneus
    const inputDurabilidade = document.getElementById('pneus-durabilidade');
    const inputPneuDianteiro = document.getElementById('pneus-troca');
    const inputPneuTraseiro = document.getElementById('pneus-rodizio');

    if (!veiculo.pneus) {
        veiculo.pneus = { durabilidadeEstimada: 10000, ultimaTrocaDianteiro: '', ultimaTrocaTraseiro: '' };
    }

    if (inputDurabilidade) veiculo.pneus.durabilidadeEstimada = parseInt(inputDurabilidade.value) || 10000;
    if (inputPneuDianteiro) veiculo.pneus.ultimaTrocaDianteiro = inputPneuDianteiro.value;
    if (inputPneuTraseiro) veiculo.pneus.ultimaTrocaTraseiro = inputPneuTraseiro.value;

    // Salva no banco local e atualiza a tela
    localStorage.setItem('myself_mechanic_veiculos', JSON.stringify(listaVeiculos));
    abrirPainelVeiculo(veiculoAtivoIndex); // Atualiza os blocos e textos na tela
    alert("✅ Todas as datas e dados de pneus foram atualizados com sucesso!");
}

function salvarDadosVeiculoAtivo() {
    const veiculo = listaVeiculos[veiculoAtivoIndex];

    veiculo.ipva.pago = checkIpva.checked;
    
    // Captura os dados de pneus do bloco atualizado
    const inputDurabilidade = document.getElementById('pneus-durabilidade');
    const inputPneuDianteiro = document.getElementById('pneus-troca');
    const inputPneuTraseiro = document.getElementById('pneus-rodizio');

    if (!veiculo.pneus) {
        veiculo.pneus = { durabilidadeEstimada: 10000, ultimaTrocaDianteiro: '', ultimaTrocaTraseiro: '' };
    }

    if (inputDurabilidade) veiculo.pneus.durabilidadeEstimada = parseInt(inputDurabilidade.value) || 10000;
    if (inputPneuDianteiro) veiculo.pneus.ultimaTrocaDianteiro = inputPneuDianteiro.value;
    if (inputPneuTraseiro) veiculo.pneus.ultimaTrocaTraseiro = inputPneuTraseiro.value;

    localStorage.setItem('myself_mechanic_veiculos', JSON.stringify(listaVeiculos));
    abrirPainelVeiculo(veiculoAtivoIndex);
    alert('Alterações salvas com sucesso!');
}

function excluirVeiculoAtivo() {
    const veiculo = listaVeiculos[veiculoAtivoIndex];
    const confirmar = confirm(`Tem certeza que deseja excluir permanentemente o veículo "${veiculo.nome}"?`);
    
    if (confirmar) {
        listaVeiculos.splice(veiculoAtivoIndex, 1);
        localStorage.setItem('myself_mechanic_veiculos', JSON.stringify(listaVeiculos));
        
        alert('Veículo excluído com sucesso!');
        
        telaDetalhes.classList.add('hidden');
        telaDashboard.classList.remove('hidden');
        renderizarDashboard();
    }
}