/**
 * SISTEMA WEB — TRANSPORTADORA TAQUARUÇU
 * IHC Navigable Prototype & Design System Demonstration
 * Core JS Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------
    // DATABASE INITIALIZATION & SAMPLE DATA
    // -------------------------------------------------------------
    const DEFAULT_ORDERS = [
        {
            id: 'TAQ-12345',
            date: '2026-05-22',
            time: '14:30',
            description: '12 Caixas de Calçados de Couro',
            serviceType: 'Estadual',
            destination: 'Av. Tocantins, 450 - Taquaruçu, Palmas - TO',
            cepOrigem: '77006-020',
            cepDestino: '77260-000',
            peso: 45,
            value: 249.90,
            status: 'Enviado',
            driverName: 'Carlos Oliveira',
            vehicle: 'Caminhão Mercedes-Benz Actros',
            plate: 'TAQ-4A26'
        },
        {
            id: 'TAQ-98765',
            date: '2026-05-21',
            time: '09:15',
            description: 'Componentes e Peças Hidráulicas',
            serviceType: 'Nacional',
            destination: 'Rua das Flores, 102 - Setor Sul, Goiânia - GO',
            cepOrigem: '77006-020',
            cepDestino: '74003-010',
            peso: 120,
            value: 599.90,
            status: 'Entregue',
            driverName: 'Ana Maria Souza',
            vehicle: 'Caminhão Scania R450',
            plate: 'TAQ-9B82'
        },
        {
            id: 'TAQ-54321',
            date: '2026-05-22',
            time: '16:00',
            description: 'Cesta Básica de Alimentos Orgânicos',
            serviceType: 'Regional',
            destination: 'Rua 5, Q. 12 - Aureny III, Palmas - TO',
            cepOrigem: '77006-020',
            cepDestino: '77062-100',
            peso: 15,
            value: 89.90,
            status: 'Aguardando',
            driverName: 'Pedro Silva',
            vehicle: 'Furgão Renault Master',
            plate: 'TAQ-1C34'
        },
        {
            id: 'TAQ-45678',
            date: '2026-05-20',
            time: '10:00',
            description: '3 Paletes de Papel A4 para Escritório',
            serviceType: 'Estadual',
            destination: 'Av. Castelo Branco, 89 - Gurupi - TO',
            cepOrigem: '77006-020',
            cepDestino: '77402-050',
            peso: 210,
            value: 349.90,
            status: 'Cancelado',
            driverName: 'Carlos Oliveira',
            vehicle: 'Caminhão Mercedes-Benz Actros',
            plate: 'TAQ-4A26'
        }
    ];

    let orders = [];
    let isOffline = false;
    let currentRole = 'cliente'; // 'cliente' ou 'fornecedor'
    let currentFontScale = 1.0;
    let notifications = [
        { id: 1, type: 'info', text: 'Bem-vindo ao sistema de transporte!', time: 'Agora mesmo' },
        { id: 2, type: 'warning', text: 'Carga TAQ-12345 foi despachada para entrega.', time: 'Há 10 minutos' }
    ];

    function initDatabase() {
        const stored = localStorage.getItem('taquarucu_orders');
        if (stored) {
            orders = JSON.parse(stored);
        } else {
            orders = [...DEFAULT_ORDERS];
            localStorage.setItem('taquarucu_orders', JSON.stringify(orders));
        }
        updateMetrics();
        renderActivityLogs();
        renderNotifications();
    }

    function saveDatabase() {
        localStorage.setItem('taquarucu_orders', JSON.stringify(orders));
        updateMetrics();
        renderActivityLogs();
    }

    // -------------------------------------------------------------
    // ROUTING SYSTEM (SPA)
    // -------------------------------------------------------------
    const navLinks = document.querySelectorAll('.nav-link');
    const screens = document.querySelectorAll('.app-screen');
    const pageTitle = document.getElementById('page-title');

    function navigateTo(screenId) {
        // Ocultar todas as telas
        screens.forEach(screen => screen.classList.add('hidden'));
        
        // Exibir a tela ativa
        const targetScreen = document.getElementById(`screen-${screenId}`);
        if (targetScreen) {
            targetScreen.classList.remove('hidden');
        }

        // Atualizar links ativos na sidebar
        navLinks.forEach(link => {
            if (link.getAttribute('data-screen') === screenId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });

        // Atualizar título no Header
        const titles = {
            'dashboard': 'Painel Geral de Controle',
            'servicos': 'Nossos Serviços de Frete',
            'solicitar': 'Solicitar Novo Transporte',
            'pedidos': 'Gerenciamento de Pedidos',
            'rastreamento': 'Rastreamento de Carga',
            'fornecedor': 'Painel do Fornecedor',
            'financeiro': 'Controle Financeiro e Faturamento',
            'chat': 'Suporte & Comunicação',
            'configuracoes': 'Configurações do Perfil',
            'design-system': 'Design System & IHC'
        };
        pageTitle.textContent = titles[screenId] || 'Dashboard';
        
        // Ações adicionais por tela
        if (screenId === 'pedidos') {
            renderOrdersTable();
        } else if (screenId === 'fornecedor') {
            checkFornecedorPermission();
        }

        // Re-executar o Lucide para atualizar novos ícones renderizados
        lucide.createIcons();
    }

    // Monitorar clique nos links de navegação
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetScreen = link.getAttribute('data-screen');
            window.location.hash = targetScreen;
            navigateTo(targetScreen);
        });
    });

    // Monitorar carregamento inicial e hashchange
    function handleInitialRoute() {
        const hash = window.location.hash.substring(1);
        if (hash) {
            navigateTo(hash);
        } else {
            navigateTo('dashboard');
        }
    }
    window.addEventListener('hashchange', handleInitialRoute);

    // -------------------------------------------------------------
    // ROLE SWITCHER (IHC FEATURE & PERMISSION STATE)
    // -------------------------------------------------------------
    const roleSelect = document.getElementById('user-role-select');
    const quickProfileDisplay = document.getElementById('quick-profile-display');

    roleSelect.addEventListener('change', (e) => {
        currentRole = e.target.value;
        quickProfileDisplay.textContent = currentRole === 'cliente' ? 'Cliente (Comerciante)' : 'Fornecedor (Transportadora)';
        
        // Atualizar avatar
        const initials = document.querySelector('.avatar-initials');
        initials.textContent = currentRole === 'cliente' ? 'LU' : 'TA';
        
        showToast(
            'Sucesso',
            `Perfil alterado para ${currentRole.toUpperCase()} com sucesso!`,
            'success'
        );

        // Atualizar painel do fornecedor se estiver nele
        if (window.location.hash === '#fornecedor') {
            checkFornecedorPermission();
        }
    });

    function checkFornecedorPermission() {
        const denied = document.getElementById('fornecedor-access-denied');
        const content = document.getElementById('fornecedor-content');
        
        if (currentRole === 'fornecedor') {
            denied.classList.add('hidden');
            content.classList.remove('hidden');
            renderFornecedorPanel();
        } else {
            denied.classList.remove('hidden');
            content.classList.add('hidden');
        }
    }

    document.getElementById('btn-switch-to-fornecedor-now').addEventListener('click', () => {
        roleSelect.value = 'fornecedor';
        roleSelect.dispatchEvent(new Event('change'));
    });

    // -------------------------------------------------------------
    // METRICS & CHARTS UPDATING
    // -------------------------------------------------------------
    function updateMetrics() {
        const countCompleted = orders.filter(o => o.status === 'Entregue').length;
        const countTransit = orders.filter(o => o.status === 'Enviado').length;
        const countPending = orders.filter(o => o.status === 'Aguardando').length;
        const totalRevenue = orders
            .filter(o => o.status !== 'Cancelado')
            .reduce((acc, o) => acc + o.value, 0);

        document.getElementById('stat-completed').textContent = countCompleted;
        document.getElementById('stat-transit').textContent = countTransit;
        document.getElementById('stat-pending').textContent = countPending;
        document.getElementById('stat-revenue').textContent = `R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

        // Atualizar badges do menu
        document.getElementById('badge-pedidos-count').textContent = orders.length;
        document.getElementById('badge-pending-count').textContent = countPending;
    }

    // -------------------------------------------------------------
    // DYNAMIC ACTIVITY LOGS
    // -------------------------------------------------------------
    function renderActivityLogs() {
        const list = document.getElementById('activity-log-list');
        list.innerHTML = '';

        // Pegar as 4 atividades mais recentes baseadas em pedidos
        const sorted = [...orders].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 4);

        if (sorted.length === 0) {
            list.innerHTML = '<p class="text-muted" style="font-size: 13px;">Nenhuma atividade recente.</p>';
            return;
        }

        sorted.forEach(order => {
            const item = document.createElement('div');
            item.className = 'activity-item';
            
            let statusIcon = 'clock';
            let iconClass = 'text-warning';
            let statusText = 'criado no sistema';

            if (order.status === 'Enviado') {
                statusIcon = 'truck';
                iconClass = 'text-info';
                statusText = 'despachado para transporte';
            } else if (order.status === 'Entregue') {
                statusIcon = 'check-circle';
                iconClass = 'text-success';
                statusText = 'entregue no destino';
            } else if (order.status === 'Cancelado') {
                statusIcon = 'alert-triangle';
                iconClass = 'text-danger';
                statusText = 'cancelado pelo solicitante';
            }

            item.innerHTML = `
                <i data-lucide="${statusIcon}" class="activity-item-icon ${iconClass}"></i>
                <div class="activity-item-details">
                    <p>Pedido <strong>${order.id}</strong> (${order.serviceType}) foi ${statusText}.</p>
                    <span>${order.date} às ${order.time}</span>
                </div>
            `;
            list.appendChild(item);
        });
        lucide.createIcons();
    }

    // -------------------------------------------------------------
    // INTERACTIVE FREIGHT CALCULATOR & FORM VALIDATION
    // -------------------------------------------------------------
    const form = document.getElementById('frete-request-form');
    const selectServico = document.getElementById('select-tipo-servico');
    const inputPeso = document.getElementById('input-peso');
    const inputCepOrigem = document.getElementById('input-cep-origem');
    const inputCepDestino = document.getElementById('input-cep-destino');
    const inputEndereco = document.getElementById('input-endereco-destino');
    const inputDescricao = document.getElementById('input-descricao');

    // Máscara de CEP (00000-000)
    function applyCepMask(input) {
        input.addEventListener('input', (e) => {
            let val = e.target.value.replace(/\D/g, '');
            if (val.length > 5) {
                val = val.substring(0, 5) + '-' + val.substring(5, 8);
            }
            e.target.value = val;
            calculateLivePrice();
        });
    }
    applyCepMask(inputCepOrigem);
    applyCepMask(inputCepDestino);
    
    inputPeso.addEventListener('input', calculateLivePrice);
    selectServico.addEventListener('change', calculateLivePrice);

    function calculateLivePrice() {
        const servico = selectServico.value;
        const peso = parseFloat(inputPeso.value) || 0;
        
        let basePrice = 0;
        if (servico === 'Regional') basePrice = 89.90;
        else if (servico === 'Estadual') basePrice = 249.90;
        else if (servico === 'Nacional') basePrice = 599.90;

        if (basePrice === 0) {
            document.getElementById('calc-base').textContent = 'R$ 0,00';
            document.getElementById('calc-taxa').textContent = 'R$ 0,00';
            document.getElementById('calc-total').textContent = 'R$ 0,00';
            return;
        }

        // Taxa adicional baseada no peso: R$ 1.50 por kg acima de 10kg
        const pesoAdicional = Math.max(0, peso - 10);
        const taxa = pesoAdicional * 1.85;
        const total = basePrice + taxa;

        document.getElementById('calc-base').textContent = `R$ ${basePrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        document.getElementById('calc-taxa').textContent = `R$ ${taxa.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        document.getElementById('calc-total').textContent = `R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
    }

    // Formulário Submit (Criação de Pedido)
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        if (isOffline) {
            showToast('Ação Bloqueada', 'Não é possível solicitar fretes em modo offline!', 'error');
            return;
        }

        // Validar Formulário
        let isValid = true;

        // Resetar erros
        const errorMsgs = document.querySelectorAll('.error-msg');
        errorMsgs.forEach(msg => msg.classList.remove('show'));
        const inputs = form.querySelectorAll('input, select');
        inputs.forEach(inp => inp.classList.remove('input-error'));

        // Validações individuais
        if (!inputCepOrigem.value || inputCepOrigem.value.length < 9) {
            document.getElementById('err-cep-origem').classList.add('show');
            inputCepOrigem.classList.add('input-error');
            isValid = false;
        }
        if (!inputCepDestino.value || inputCepDestino.value.length < 9) {
            document.getElementById('err-cep-destino').classList.add('show');
            inputCepDestino.classList.add('input-error');
            isValid = false;
        }
        if (!inputEndereco.value.trim()) {
            document.getElementById('err-endereco').classList.add('show');
            inputEndereco.classList.add('input-error');
            isValid = false;
        }
        if (!selectServico.value) {
            document.getElementById('err-servico').classList.add('show');
            selectServico.classList.add('input-error');
            isValid = false;
        }
        if (!inputPeso.value || parseFloat(inputPeso.value) <= 0) {
            document.getElementById('err-peso').classList.add('show');
            inputPeso.classList.add('input-error');
            isValid = false;
        }
        if (!inputDescricao.value.trim()) {
            document.getElementById('err-descricao').classList.add('show');
            inputDescricao.classList.add('input-error');
            isValid = false;
        }

        if (!isValid) {
            showToast('Erro de Validação', 'Por favor, corrija os erros sinalizados no formulário.', 'error');
            return;
        }

        // Criar Pedido
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');

        const servico = selectServico.value;
        const peso = parseFloat(inputPeso.value) || 0;
        let basePrice = servico === 'Regional' ? 89.90 : servico === 'Estadual' ? 249.90 : 599.90;
        const pesoAdicional = Math.max(0, peso - 10);
        const totalValue = basePrice + (pesoAdicional * 1.85);

        // Atribuir Motorista Aleatório
        const drivers = [
            { name: 'Carlos Oliveira', vehicle: 'Caminhão Mercedes-Benz Actros', plate: 'TAQ-4A26' },
            { name: 'Ana Maria Souza', vehicle: 'Caminhão Scania R450', plate: 'TAQ-9B82' },
            { name: 'Pedro Silva', vehicle: 'Furgão Renault Master', plate: 'TAQ-1C34' }
        ];
        const assignedDriver = drivers[Math.floor(Math.random() * drivers.length)];

        const newOrder = {
            id: 'TAQ-' + Math.floor(10000 + Math.random() * 90000),
            date: `${year}-${month}-${day}`,
            time: `${hours}:${minutes}`,
            description: inputDescricao.value,
            serviceType: servico,
            destination: inputEndereco.value,
            cepOrigem: inputCepOrigem.value,
            cepDestino: inputCepDestino.value,
            peso: peso,
            value: totalValue,
            status: 'Aguardando',
            driverName: assignedDriver.name,
            vehicle: assignedDriver.vehicle,
            plate: assignedDriver.plate
        };

        // Adicionar Loading simulado e redirecionar
        simulateLoadingBar(1000, () => {
            orders.unshift(newOrder);
            saveDatabase();
            
            // Adicionar Notificação
            addNotification('info', `Novo pedido ${newOrder.id} criado com sucesso.`);

            showToast('Pedido Criado', `O frete código ${newOrder.id} foi registrado no sistema.`, 'success');
            
            // Limpar formulário
            form.reset();
            document.getElementById('calc-base').textContent = 'R$ 0,00';
            document.getElementById('calc-taxa').textContent = 'R$ 0,00';
            document.getElementById('calc-total').textContent = 'R$ 0,00';

            window.location.hash = 'pedidos';
            navigateTo('pedidos');
        });
    });

    // Cancelar no formulário
    document.getElementById('btn-cancel-form').addEventListener('click', () => {
        form.reset();
        window.location.hash = 'servicos';
        navigateTo('servicos');
    });

    // Botões dos Cards Rápidos de Solicitação
    document.addEventListener('click', (e) => {
        if (e.target.closest('.btn-solicitar-servico')) {
            const btn = e.target.closest('.btn-solicitar-servico');
            const tipo = btn.getAttribute('data-tipo');
            
            window.location.hash = 'solicitar';
            navigateTo('solicitar');
            
            selectServico.value = tipo;
            selectServico.dispatchEvent(new Event('change'));
        }
    });

    // -------------------------------------------------------------
    // TELA 4: GERENCIAMENTO DE PEDIDOS (LISTAGEM & FILTROS)
    // -------------------------------------------------------------
    const searchInput = document.getElementById('pedidos-search-input');
    const filterButtons = document.querySelectorAll('.filter-btn');
    let activeFilter = 'todos';

    function renderOrdersTable() {
        const tbody = document.getElementById('pedidos-table-body');
        const emptyState = document.getElementById('pedidos-empty-state');
        const tableWrapper = document.getElementById('pedidos-table-wrapper');

        tbody.innerHTML = '';
        
        // Filtrar e buscar pedidos
        const query = searchInput.value.toLowerCase();
        const filtered = orders.filter(order => {
            const matchesSearch = order.id.toLowerCase().includes(query) || 
                                  order.description.toLowerCase().includes(query) || 
                                  order.destination.toLowerCase().includes(query);
            
            const matchesFilter = activeFilter === 'todos' || order.status === activeFilter;
            
            return matchesSearch && matchesFilter;
        });

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            tableWrapper.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        tableWrapper.classList.remove('hidden');

        filtered.forEach(order => {
            const tr = document.createElement('tr');
            
            // Formatar Status Badge
            const badgeClass = order.status.toLowerCase();
            const formattedDate = order.date.split('-').reverse().join('/');

            tr.innerHTML = `
                <td><strong>${order.id}</strong></td>
                <td>${formattedDate}</td>
                <td>${order.description}</td>
                <td>${order.serviceType}</td>
                <td><span title="${order.destination}">${order.destination.substring(0, 30)}...</span></td>
                <td>R$ ${order.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td><span class="status-badge ${badgeClass}">${order.status}</span></td>
                <td class="actions-cell">
                    <button class="btn-icon-only text-primary btn-track-order" data-code="${order.id}" title="Rastrear"><i data-lucide="map-pin"></i></button>
                    ${order.status === 'Aguardando' ? `
                    <button class="btn-icon-only text-danger btn-cancel-order" data-id="${order.id}" title="Cancelar"><i data-lucide="x-circle"></i></button>
                    ` : ''}
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Eventos dos botões de ação na tabela
        document.querySelectorAll('.btn-track-order').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const code = e.currentTarget.getAttribute('data-code');
                document.getElementById('tracking-code-input').value = code;
                window.location.hash = 'rastreamento';
                navigateTo('rastreamento');
                performTracking(code);
            });
        });

        document.querySelectorAll('.btn-cancel-order').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                cancelOrder(id);
            });
        });

        lucide.createIcons();
    }

    searchInput.addEventListener('input', renderOrdersTable);

    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterButtons.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            activeFilter = e.currentTarget.getAttribute('data-filter');
            renderOrdersTable();
        });
    });

    function cancelOrder(id) {
        if (isOffline) {
            showToast('Ação Bloqueada', 'Não é possível cancelar fretes em modo offline!', 'error');
            return;
        }

        const idx = orders.findIndex(o => o.id === id);
        if (idx !== -1) {
            orders[idx].status = 'Cancelado';
            saveDatabase();
            addNotification('warning', `Pedido ${id} foi cancelado.`);
            showToast('Pedido Cancelado', `O transporte ${id} foi cancelado com sucesso.`, 'warning');
            renderOrdersTable();
        }
    }

    // -------------------------------------------------------------
    // TELA 5: INTERACTIVE TRACKING SYSTEM
    // -------------------------------------------------------------
    const searchTrackBtn = document.getElementById('btn-search-tracking');
    const trackInput = document.getElementById('tracking-code-input');
    const trackingResult = document.getElementById('tracking-result-container');

    searchTrackBtn.addEventListener('click', () => {
        const code = trackInput.value.trim().toUpperCase();
        performTracking(code);
    });

    trackInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const code = trackInput.value.trim().toUpperCase();
            performTracking(code);
        }
    });

    function performTracking(code) {
        if (!code) {
            showToast('Erro de Rastreamento', 'Insira um código de carga válido.', 'error');
            return;
        }

        const order = orders.find(o => o.id.toUpperCase() === code);

        if (!order) {
            trackingResult.classList.add('hidden');
            showToast('Carga não encontrada', `Nenhum frete com o código ${code} foi localizado.`, 'error');
            return;
        }

        // Exibir painel de resultados
        trackingResult.classList.remove('hidden');

        // Preencher Resumo
        document.getElementById('track-disp-code').textContent = order.id;
        document.getElementById('track-disp-eta').textContent = order.status === 'Entregue' ? 'Entregue' : order.status === 'Cancelado' ? 'Cancelado' : '24h - 48h';
        document.getElementById('track-disp-price').textContent = `R$ ${order.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        
        const badge = document.getElementById('track-disp-status');
        badge.textContent = order.status;
        badge.className = `status-badge ${order.status.toLowerCase()}`;

        // Preencher Motorista e Veículo
        document.getElementById('driver-name').textContent = order.driverName;
        document.getElementById('vehicle-model').textContent = order.vehicle;
        document.getElementById('vehicle-plate').textContent = order.plate;

        // Resetar Timeline classes
        const stepRec = document.getElementById('step-received');
        const stepTrans = document.getElementById('step-transit');
        const stepDeliv = document.getElementById('step-delivering');
        const stepComp = document.getElementById('step-completed');

        const steps = [stepRec, stepTrans, stepDeliv, stepComp];
        steps.forEach(s => s.className = 'timeline-item');

        const timeRec = document.getElementById('time-step-received');
        const timeTrans = document.getElementById('time-step-transit');
        const timeDeliv = document.getElementById('time-step-delivering');
        const timeComp = document.getElementById('time-step-completed');

        // Formatar datas para exibir na timeline
        const baseDate = order.date.split('-').reverse().join('/') + ' às ' + order.time;
        timeRec.textContent = baseDate;

        // Atualizar estados visuais baseados no status da carga
        if (order.status === 'Aguardando') {
            stepRec.classList.add('active');
            timeTrans.textContent = 'Aguardando coleta...';
            timeDeliv.textContent = 'Na fila de expedição...';
            timeComp.textContent = 'Pendente...';
        } else if (order.status === 'Enviado') {
            stepRec.classList.add('completed');
            stepTrans.classList.add('active');
            timeTrans.textContent = order.date.split('-').reverse().join('/') + ' às 16:00';
            timeDeliv.textContent = 'Carga em transporte rodoviário...';
            timeComp.textContent = 'Pendente...';
        } else if (order.status === 'Entregue') {
            stepRec.classList.add('completed');
            stepTrans.classList.add('completed');
            stepDeliv.classList.add('completed');
            stepComp.classList.add('completed');
            timeTrans.textContent = order.date.split('-').reverse().join('/') + ' às 16:00';
            timeDeliv.textContent = order.date.split('-').reverse().join('/') + ' às 10:00';
            timeComp.textContent = order.date.split('-').reverse().join('/') + ' às 15:45';
        } else if (order.status === 'Cancelado') {
            stepRec.classList.add('completed');
            stepTrans.classList.add('timeline-item');
            stepTrans.innerHTML = `
                <div class="timeline-marker bg-danger"><i data-lucide="x"></i></div>
                <div class="timeline-content" style="border-color: rgba(239, 68, 68, 0.2);">
                    <h4 class="text-danger">Transporte Cancelado</h4>
                    <p class="time">${baseDate}</p>
                    <p class="desc">A operação deste frete foi cancelada e estornada.</p>
                </div>
            `;
            timeTrans.textContent = 'Cancelado';
            timeDeliv.textContent = 'Cancelado';
            timeComp.textContent = 'Cancelado';
        }

        lucide.createIcons();
    }

    // -------------------------------------------------------------
    // TELA 6: PAINEL DO FORNECEDOR / TRANSPORTADORA OPERATIONAL
    // -------------------------------------------------------------
    function renderFornecedorPanel() {
        const list = document.getElementById('fornecedor-pending-list');
        list.innerHTML = '';

        // Obter pedidos que estão "Aguardando" ou "Enviado"
        const actionable = orders.filter(o => o.status === 'Aguardando' || o.status === 'Enviado');

        if (actionable.length === 0) {
            list.innerHTML = '<p class="text-muted" style="padding: var(--space-md);">Nenhum frete pendente para triagem.</p>';
            return;
        }

        actionable.forEach(order => {
            const card = document.createElement('div');
            card.className = 'fornecedor-order-card';
            
            let btnAction = '';
            if (order.status === 'Aguardando') {
                btnAction = `
                    <button class="btn btn-warning btn-sm btn-fwd-transit" data-id="${order.id}">
                        Iniciar Envio <i data-lucide="truck"></i>
                    </button>
                `;
            } else if (order.status === 'Enviado') {
                btnAction = `
                    <button class="btn btn-success btn-sm btn-fwd-complete" data-id="${order.id}">
                        Confirmar Entrega <i data-lucide="check"></i>
                    </button>
                `;
            }

            card.innerHTML = `
                <div class="details">
                    <h4>Carga: ${order.id} (${order.serviceType})</h4>
                    <span>Carga: ${order.description}</span>
                    <span>Destino: ${order.destination}</span>
                    <span class="tag">Status: ${order.status}</span>
                </div>
                <div class="fornecedor-actions-row">
                    ${btnAction}
                </div>
            `;
            list.appendChild(card);
        });

        // Eventos de alteração de status
        document.querySelectorAll('.btn-fwd-transit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                updateOrderStatus(id, 'Enviado');
            });
        });

        document.querySelectorAll('.btn-fwd-complete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.currentTarget.getAttribute('data-id');
                updateOrderStatus(id, 'Entregue');
            });
        });

        lucide.createIcons();
    }

    function updateOrderStatus(id, newStatus) {
        if (isOffline) {
            showToast('Ação Bloqueada', 'Não é possível atualizar pedidos em modo offline!', 'error');
            return;
        }

        const idx = orders.findIndex(o => o.id === id);
        if (idx !== -1) {
            orders[idx].status = newStatus;
            saveDatabase();
            
            let actionText = newStatus === 'Enviado' ? 'despachada' : 'entregue';
            addNotification('info', `Carga ${id} foi ${actionText}.`);
            showToast('Status Atualizado', `A carga ${id} agora está como ${newStatus}.`, 'success');
            
            renderFornecedorPanel();
        }
    }

    // -------------------------------------------------------------
    // TELA 8: LIVE CHAT SIMULATOR WITH BOT
    // -------------------------------------------------------------
    const sendChatBtn = document.getElementById('btn-send-message');
    const chatInput = document.getElementById('chat-text-input');
    const chatMsgContainer = document.getElementById('chat-messages-container');

    sendChatBtn.addEventListener('click', sendChatMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });

    function sendChatMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Limpar input
        chatInput.value = '';

        // Obter hora atual
        const now = new Date();
        const timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

        // Mensagem do usuário
        const userMsg = document.createElement('div');
        userMsg.className = 'msg-bubble sent';
        userMsg.innerHTML = `
            <span class="sender-name">Você</span>
            <p>${text}</p>
            <span class="time">${timeStr}</span>
        `;
        chatMsgContainer.appendChild(userMsg);
        
        // Auto scroll
        chatMsgContainer.scrollTop = chatMsgContainer.scrollHeight;

        // Resposta do Robô Simulado (2s delay)
        simulateBotTypingAndResponse(text);
    }

    function simulateBotTypingAndResponse(userText) {
        // Balão de digitação
        const typingIndicator = document.createElement('div');
        typingIndicator.className = 'msg-bubble received system';
        typingIndicator.id = 'bot-typing-indicator';
        typingIndicator.innerHTML = '<span>Atendente Taquaruçu está digitando...</span>';
        
        setTimeout(() => {
            chatMsgContainer.appendChild(typingIndicator);
            chatMsgContainer.scrollTop = chatMsgContainer.scrollHeight;
        }, 800);

        setTimeout(() => {
            // Remover indicador de digitação
            const ind = document.getElementById('bot-typing-indicator');
            if (ind) ind.remove();

            // Gerar resposta inteligente baseada na mensagem
            let responseText = "Olá, registrei sua dúvida. Um atendente de suporte humano da nossa equipe em Taquaruçu entrará em contato em breve para detalhar a sua rota.";
            const t = userText.toLowerCase();

            if (t.includes('olá') || t.includes('ola') || t.includes('bom dia') || t.includes('boa tarde')) {
                responseText = "Olá! Como posso ajudar você hoje com os fretes da Transportadora Taquaruçu?";
            } else if (t.includes('rastrear') || t.includes('codigo') || t.includes('código') || t.includes('taq')) {
                responseText = "Para consultar o status em tempo real, basta acessar a nossa aba **Rastrear Carga** no menu lateral e digitar o código do pedido (ex: TAQ-12345).";
            } else if (t.includes('cancelar') || t.includes('cancelamento')) {
                responseText = "Pedidos com status 'Aguardando' podem ser cancelados diretamente na tela 'Meus Pedidos'. Se a carga já foi despachada ('Enviado'), solicite o cancelamento com o suporte aqui!";
            } else if (t.includes('preço') || t.includes('valor') || t.includes('custo') || t.includes('frete')) {
                responseText = "Dispomos de 3 modalidades: Regional (R$ 89,90), Estadual (R$ 249,90) e Nacional (R$ 599,90). Você pode fazer uma simulação exata usando a tela **Nova Solicitação**!";
            }

            const now = new Date();
            const timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

            const botMsg = document.createElement('div');
            botMsg.className = 'msg-bubble received';
            botMsg.innerHTML = `
                <span class="sender-name">Suporte Taquaruçu</span>
                <p>${responseText}</p>
                <span class="time">${timeStr}</span>
            `;
            chatMsgContainer.appendChild(botMsg);
            chatMsgContainer.scrollTop = chatMsgContainer.scrollHeight;

            // Alerta sonoro / Visual Notificação
            addNotification('info', 'Suporte Taquaruçu respondeu no Chat.');
            playNotificationSound();
        }, 2200);
    }

    // -------------------------------------------------------------
    // CONFIGURATIONS PANEL INTERACTIONS
    // -------------------------------------------------------------
    document.getElementById('btn-save-profile').addEventListener('click', () => {
        const name = document.getElementById('cfg-user-name').value;
        document.querySelector('.user-name').textContent = name;
        showToast('Perfil Atualizado', 'Seus dados pessoais de perfil foram gravados.', 'success');
    });

    // Toggles de Configuração
    function setupToggle(btnId, storageKey, onToggle) {
        const btn = document.getElementById(btnId);
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            const isActive = btn.classList.contains('active');
            localStorage.setItem(storageKey, isActive ? 'true' : 'false');
            if (onToggle) onToggle(isActive);
        });
    }

    // Unified theme toggle function
    function applyTheme(isDark) {
        if (isDark) {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
        // Sync sidebar toggle button label
        const themeText = document.querySelector('#theme-toggle .theme-text');
        if (themeText) {
            themeText.textContent = isDark ? 'Modo Claro' : 'Modo Escuro';
        }
        // Sync settings page toggle button
        const settingsToggle = document.getElementById('btn-toggle-dark-mode');
        if (settingsToggle) {
            settingsToggle.classList.toggle('active', isDark);
        }
        localStorage.setItem('taq_dark_mode', isDark ? 'true' : 'false');
    }

    // Sidebar theme toggle button
    const sidebarThemeBtn = document.getElementById('theme-toggle');
    sidebarThemeBtn.addEventListener('click', () => {
        const isDark = !document.body.classList.contains('dark-theme');
        applyTheme(isDark);
    });

    // Settings page dark mode toggle
    setupToggle('btn-toggle-dark-mode', 'taq_dark_mode', (active) => {
        applyTheme(active);
    });

    // Restore saved theme on load
    const savedTheme = localStorage.getItem('taq_dark_mode');
    if (savedTheme === 'true') {
        applyTheme(true);
    }

    setupToggle('btn-toggle-sound', 'taq_sound_active');
    setupToggle('btn-toggle-filter-persist', 'taq_filter_persist');

    // Botões de reset e limpeza do banco
    document.getElementById('btn-clear-localstorage').addEventListener('click', () => {
        localStorage.removeItem('taquarucu_orders');
        orders = [];
        saveDatabase();
        showToast('Banco Limpo', 'Todos os pedidos criados foram apagados.', 'warning');
        if (window.location.hash === '#pedidos') renderOrdersTable();
    });

    document.getElementById('btn-reset-db').addEventListener('click', () => {
        orders = [...DEFAULT_ORDERS];
        saveDatabase();
        showToast('Banco Restaurado', 'Os 4 pedidos modelo de exemplo foram carregados.', 'success');
        if (window.location.hash === '#pedidos') renderOrdersTable();
    });

    // -------------------------------------------------------------
    // DESIGN SYSTEM & ACCESSIBILITY LOGIC (TAB & SWITCHERS)
    // -------------------------------------------------------------
    const dsTabs = document.querySelectorAll('.ds-tab-btn');
    const dsContents = document.querySelectorAll('.ds-tab-content');

    dsTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            dsTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const target = tab.getAttribute('data-tab');
            dsContents.forEach(c => {
                if (c.id === target) c.classList.remove('hidden');
                else c.classList.add('hidden');
            });
        });
    });

    // Controles de Acessibilidade globais e locais
    const btnContrast = document.getElementById('btn-toggle-contrast');
    const btnQuickContrast = document.getElementById('btn-quick-contrast');
    const btnDyslexia = document.getElementById('btn-toggle-dyslexia');
    const btnQuickDyslexia = document.getElementById('btn-quick-dyslexia');

    function toggleContrast() {
        document.body.classList.toggle('high-contrast');
        const active = document.body.classList.contains('high-contrast');
        btnContrast.classList.toggle('active', active);
        btnQuickContrast.classList.toggle('active', active);
        showToast('Alto Contraste', active ? 'Modo de alto contraste ativo.' : 'Modo visual normal restaurado.', 'info');
    }

    function toggleDyslexia() {
        document.body.classList.toggle('dyslexia-font');
        const active = document.body.classList.contains('dyslexia-font');
        btnDyslexia.classList.toggle('active', active);
        btnQuickDyslexia.classList.toggle('active', active);
        showToast('Fonte de Leitura', active ? 'Fonte para Dislexia ativada.' : 'Fonte padrão do sistema ativa.', 'info');
    }

    btnContrast.addEventListener('click', toggleContrast);
    btnQuickContrast.addEventListener('click', toggleContrast);
    btnDyslexia.addEventListener('click', toggleDyslexia);
    btnQuickDyslexia.addEventListener('click', toggleDyslexia);

    // Font Sizers
    function changeFontScale(delta) {
        currentFontScale = Math.min(2.0, Math.max(0.8, currentFontScale + delta));
        document.documentElement.style.setProperty('--font-scale', currentFontScale);
        showToast('Tamanho do Texto', `Escala de fonte ajustada para ${Math.round(currentFontScale * 100)}%`, 'info');
    }

    document.getElementById('btn-font-inc').addEventListener('click', () => changeFontScale(0.1));
    document.getElementById('btn-quick-font-inc').addEventListener('click', () => changeFontScale(0.1));
    document.getElementById('btn-font-dec').addEventListener('click', () => changeFontScale(-0.1));
    document.getElementById('btn-quick-font-dec').addEventListener('click', () => changeFontScale(-0.1));

    // -------------------------------------------------------------
    // INTERACTIVE TOASTS & NOTIFICATIONS ENGINE
    // -------------------------------------------------------------
    const toastContainer = document.getElementById('toast-container');

    function showToast(title, message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconName = 'info';
        if (type === 'success') iconName = 'check-circle';
        else if (type === 'error') iconName = 'alert-triangle';
        else if (type === 'warning') iconName = 'alert-circle';

        toast.innerHTML = `
            <i data-lucide="${iconName}" class="toast-icon"></i>
            <div class="toast-content">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
        `;
        
        toastContainer.appendChild(toast);
        lucide.createIcons();

        // Animar entrada
        setTimeout(() => toast.classList.add('show'), 50);

        // Remover após 3 segundos
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    }

    // Central de Notificações
    const bellBtn = document.getElementById('btn-notifications-dropdown');
    const notifPanel = document.getElementById('notifications-panel');
    const notifList = document.getElementById('notifications-list');

    bellBtn.addEventListener('click', () => {
        notifPanel.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
        if (!bellBtn.contains(e.target) && !notifPanel.contains(e.target)) {
            notifPanel.classList.add('hidden');
        }
    });

    function addNotification(type, text) {
        const newNotif = {
            id: Date.now(),
            type: type,
            text: text,
            time: 'Agora mesmo'
        };
        notifications.unshift(newNotif);
        renderNotifications();
        
        // Piscar indicador vermelho no sino
        document.querySelector('.notification-indicator').classList.remove('hidden');
    }

    function renderNotifications() {
        notifList.innerHTML = '';
        if (notifications.length === 0) {
            notifList.innerHTML = '<p class="text-muted" style="padding: var(--space-md); font-size: 12px; text-align: center;">Nenhuma notificação.</p>';
            return;
        }

        notifications.forEach(n => {
            const item = document.createElement('div');
            item.className = 'notification-item';
            
            let icon = 'info';
            let colorClass = 'text-primary';
            if (n.type === 'warning') { icon = 'alert-circle'; colorClass = 'text-warning'; }
            else if (n.type === 'error') { icon = 'alert-triangle'; colorClass = 'text-danger'; }

            item.innerHTML = `
                <i data-lucide="${icon}" class="${colorClass}"></i>
                <div class="notification-item-text">
                    <p>${n.text}</p>
                    <span>${n.time}</span>
                </div>
            `;
            notifList.appendChild(item);
        });
        lucide.createIcons();
    }

    document.getElementById('btn-clear-notifications').addEventListener('click', () => {
        notifications = [];
        renderNotifications();
        document.querySelector('.notification-indicator').classList.add('hidden');
    });

    // Alerta Sonoro
    function playNotificationSound() {
        const soundActive = localStorage.getItem('taq_sound_active') !== 'false';
        if (!soundActive) return;

        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
            osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
            
            gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
            
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
        } catch (e) {
            console.log('Áudio Context não pôde ser iniciado automaticamente.');
        }
    }

    // -------------------------------------------------------------
    // STATE SIMULATIONS ENGINE (THE 6 MANDATORY STATES)
    // -------------------------------------------------------------
    const simLoading = document.getElementById('sim-btn-loading');
    const simSuccess = document.getElementById('sim-btn-success');
    const simError = document.getElementById('sim-btn-error');
    const simValidation = document.getElementById('sim-btn-validation');
    const simEmpty = document.getElementById('sim-btn-empty');
    const simOffline = document.getElementById('sim-btn-offline');

    // 1. Simular Loading progressivo
    function simulateLoadingBar(duration, callback) {
        const bar = document.getElementById('top-loading-bar');
        bar.style.width = '0%';
        bar.style.opacity = '1';
        
        let start = null;
        function step(timestamp) {
            if (!start) start = timestamp;
            const progress = timestamp - start;
            const pct = Math.min(100, (progress / duration) * 100);
            bar.style.width = `${pct}%`;
            
            if (progress < duration) {
                window.requestAnimationFrame(step);
            } else {
                setTimeout(() => {
                    bar.style.opacity = '0';
                    if (callback) callback();
                }, 200);
            }
        }
        window.requestAnimationFrame(step);
    }

    simLoading.addEventListener('click', () => {
        const overlay = document.getElementById('loading-overlay');
        overlay.classList.remove('hidden');
        
        simulateLoadingBar(2000, () => {
            overlay.classList.add('hidden');
            showToast('Concluído', 'Carregamento finalizado com sucesso.', 'success');
        });
    });

    // 2. Simular Sucesso
    simSuccess.addEventListener('click', () => {
        playNotificationSound();
        showToast(
            'Sucesso Operacional',
            'O faturamento mensal foi processado e gerou os respectivos arquivos fiscais de frete.',
            'success'
        );
    });

    // 3. Simular Erro
    simError.addEventListener('click', () => {
        showToast(
            'Falha de Servidor (Erro 500)',
            'Não foi possível se conectar aos servidores do SEFAZ para emissão do Manifesto de Carga.',
            'error'
        );
    });

    // 4. Simular Validação
    simValidation.addEventListener('click', () => {
        window.location.hash = 'solicitar';
        navigateTo('solicitar');
        
        // Forçar exibição de erro no formulário
        inputCepOrigem.value = '123';
        inputCepDestino.value = '987';
        inputPeso.value = '-5';
        inputEndereco.value = '';
        inputDescricao.value = '';
        
        form.querySelector('button[type="submit"]').click();
        
        showToast(
            'Modo Validação Ativo',
            'Campos preenchidos incorretamente para demonstrar o tratamento IHC.',
            'warning'
        );
    });

    // 5. Simular Lista Vazia (Empty State)
    let originalOrdersCopy = [];
    simEmpty.addEventListener('click', () => {
        const btn = simEmpty;
        btn.classList.toggle('active');
        const isActive = btn.classList.contains('active');

        if (isActive) {
            originalOrdersCopy = [...orders];
            orders = [];
            showToast('Estado Vazio Ativado', 'O banco de dados de pedidos foi simulado como vazio temporariamente.', 'warning');
        } else {
            orders = originalOrdersCopy.length > 0 ? [...originalOrdersCopy] : [...DEFAULT_ORDERS];
            showToast('Banco Restaurado', 'Seus pedidos voltaram a ser carregados.', 'success');
        }
        
        updateMetrics();
        if (window.location.hash === '#pedidos') {
            renderOrdersTable();
        }
    });

    // 6. Simular Offline (Sem Conexão ou Permissão)
    simOffline.addEventListener('click', toggleOfflineMode);
    document.getElementById('btn-reconnect-banner').addEventListener('click', toggleOfflineMode);

    function toggleOfflineMode() {
        isOffline = !isOffline;
        simOffline.classList.toggle('active', isOffline);
        
        const banner = document.getElementById('offline-banner');
        if (isOffline) {
            banner.classList.remove('hidden');
            document.body.style.paddingTop = '40px';
            showToast('Modo Offline Ativo', 'Desconectado dos servidores locais. Algumas ações foram bloqueadas.', 'error');
        } else {
            banner.classList.add('hidden');
            document.body.style.paddingTop = '0px';
            showToast('Conectado', 'Conexão restabelecida. Operação normal ativa.', 'success');
        }
    }

    // -------------------------------------------------------------
    // MOBILE NAV DRAWER
    // -------------------------------------------------------------
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const sidebar = document.getElementById('app-sidebar');

    btnMobileMenu.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
    });

    // Fechar menu mobile se clicar em qualquer link da sidebar
    document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
        link.addEventListener('click', () => {
            sidebar.classList.remove('mobile-open');
        });
    });
    // FLOATING SIMULATION DRAWER - Toggle
    const simTrigger = document.getElementById('floating-sim-trigger');
    const simDrawer = document.getElementById('floating-sim-drawer');
    if (simTrigger && simDrawer) {
        simTrigger.addEventListener('click', () => {
            const isOpen = simDrawer.classList.toggle('open');
            simDrawer.setAttribute('aria-hidden', !isOpen);
        });
        // Close drawer when clicking outside
        document.addEventListener('click', (e) => {
            if (!simDrawer.contains(e.target) && !simTrigger.contains(e.target) && simDrawer.classList.contains('open')) {
                simDrawer.classList.remove('open');
                simDrawer.setAttribute('aria-hidden', 'true');
            }
        });
    }
    // -------------------------------------------------------------
    // SYSTEM LAUNCH
    // -------------------------------------------------------------
    initDatabase();
    handleInitialRoute();
});
