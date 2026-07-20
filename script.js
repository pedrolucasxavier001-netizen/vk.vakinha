// Dados das campanhas (simulado com localStorage)
const STORAGE_KEY = 'vaquinhas_campaigns';

// Chave PIX que recebe os apoios de todas as campanhas
const PIX_KEY = '760303a7-780a-47e8-ad47-127ab535ae79';

// ===== Geração de PIX (padrão BR Code / EMV do Banco Central) =====

// CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF) exigido pelo padrão PIX
function crc16(payload) {
    let crc = 0xFFFF;
    for (let i = 0; i < payload.length; i++) {
        crc ^= (payload.charCodeAt(i) << 8);
        for (let j = 0; j < 8; j++) {
            if ((crc & 0x8000) !== 0) {
                crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
            } else {
                crc = (crc << 1) & 0xFFFF;
            }
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Monta um campo no formato ID + Tamanho (2 dígitos) + Valor, exigido pelo padrão EMV
function tlv(id, value) {
    const len = String(value.length).padStart(2, '0');
    return `${id}${len}${value}`;
}

// Gera o "copia e cola" do PIX (payload EMV) para uma chave, valor e campanha específicos
function generatePixPayload({ pixKey, amount, merchantName = 'VAKINHA VK', merchantCity = 'SAO PAULO', description = '', txid = '***' }) {
    merchantName = merchantName.substring(0, 25).toUpperCase();
    merchantCity = merchantCity.substring(0, 15).toUpperCase();
    txid = (txid || '***').replace(/[^a-zA-Z0-9]/g, '').substring(0, 25) || '***';

    let merchantAccountValue = tlv('00', 'br.gov.bcb.pix') + tlv('01', pixKey);
    if (description) {
        merchantAccountValue += tlv('02', description.substring(0, 40));
    }

    let payload =
        tlv('00', '01') +                              // Payload Format Indicator
        tlv('01', amount ? '12' : '11') +               // Método (dinâmico se tem valor)
        tlv('26', merchantAccountValue) +                // Informações da conta PIX
        tlv('52', '0000') +                              // Categoria do comerciante
        tlv('53', '986') +                               // Moeda (BRL)
        (amount ? tlv('54', Number(amount).toFixed(2)) : '') + // Valor
        tlv('58', 'BR') +                                // País
        tlv('59', merchantName) +                        // Nome do recebedor
        tlv('60', merchantCity) +                        // Cidade do recebedor
        tlv('62', tlv('05', txid));                       // Identificador da transação

    payload += '6304'; // ID + tamanho do campo CRC (o valor é calculado a seguir)
    payload += crc16(payload);

    return payload;
}

// Adicionar data de verificação e ratings
const campaignMetadata = {
    1: { verified: true, rating: 4.8, updates: 3, views: 1250 },
    2: { verified: true, rating: 4.9, updates: 2, views: 2840 },
    3: { verified: true, rating: 4.7, updates: 5, views: 1890 },
    4: { verified: true, rating: 4.9, updates: 4, views: 3120 },
    5: { verified: true, rating: 4.6, updates: 2, views: 980 },
    6: { verified: true, rating: 4.8, updates: 3, views: 2150 },
    7: { verified: true, rating: 4.7, updates: 6, views: 1450 }
};

// Comentários de exemplo
const sampleComments = {
    1: [
        { author: "Ana Silva", text: "Que iniciativa linda! Desejo sucesso ao João.", date: "2024-07-19", helpful: 12 },
        { author: "Márcia Costa", text: "Compartilhei com meu grupo de amigas. Vamos ajudar!", date: "2024-07-18", helpful: 8 }
    ],
    2: [
        { author: "Professor João", text: "Carlos é um aluno excelente! Merece essa oportunidade.", date: "2024-07-19", helpful: 25 },
        { author: "Diretor da Escola", text: "Sempre apoio alunos dedicados como o Carlos.", date: "2024-07-18", helpful: 18 }
    ],
    3: [
        { author: "Vizinho Pedro", text: "Rosana é uma mãe guerreira. Vamos junto!", date: "2024-07-19", helpful: 15 },
        { author: "Socorrista", text: "Sua casa precisa de reparos urgentes mesmo. Boa sorte!", date: "2024-07-17", helpful: 11 }
    ],
    4: [
        { author: "Dr. Cardoso", text: "Esse tomógrafo vai salvar muitas vidas na comunidade.", date: "2024-07-19", helpful: 32 },
        { author: "Paciente", text: "Finalmente teremos acesso a esse tipo de exame!", date: "2024-07-18", helpful: 28 }
    ],
    5: [
        { author: "Mãe da Sofia", text: "Minha filha merece essa oportunidade de ouro!", date: "2024-07-19", helpful: 20 },
        { author: "Professora de Inglês", text: "Sofia é dedicada e vai se sair muito bem!", date: "2024-07-17", helpful: 14 }
    ],
    6: [
        { author: "Fono Silvia", text: "Joaquim vai recobrar sua qualidade de vida!", date: "2024-07-18", helpful: 16 },
        { author: "Neto", text: "Vovô merece poder nos ouvir bem!", date: "2024-07-16", helpful: 22 }
    ],
    7: [
        { author: "Mestre de Artes", text: "Essa ONG faz um trabalho incrível com as crianças.", date: "2024-07-19", helpful: 40 },
        { author: "Voluntário", text: "Já trabalhei com eles. Empresa séria, gosto muito!", date: "2024-07-18", helpful: 35 }
    ]
};

// Atualizações de campanha
const campaignUpdates = {
    1: [
        { title: "Cirurgia marcada para próxima semana!", date: "2024-07-15", content: "Conseguimos aprovar a cirurgia com médico renomado. João está animado e confiante!" },
        { title: "Obrigado pelo apoio!", date: "2024-07-10", content: "Já passamos de 50% da meta! A família inteira quer agradecer por cada um que está ajudando." }
    ],
    2: [
        { title: "Preparando documentação para mudança", date: "2024-07-18", content: "Já consegui a aprovação do dorm e estou organizando toda documentação necessária." },
        { title: "Resultado ENEM confirmado!", date: "2024-07-05", content: "Passei no ENEM e fui aprovado na UFRJ! Agora é hora de arrecadar para começar essa nova jornada." }
    ],
    3: [
        { title: "Engenheiro avaliou os danos", date: "2024-07-17", content: "O engenheiro confirmou que a estrutura está comprometida. Precisamos agir rápido!" },
        { title: "Cotação de reparos recebida", date: "2024-07-12", content: "Já temos 3 orçamentos de construtores. O mais barato e confiável é de R$ 12.500." }
    ],
    4: [
        { title: "Tomógrafo chegando em agosto!", date: "2024-07-16", content: "Confirmamos a entrega do equipamento. Equipe de técnicos já está agendada para instalação." },
        { title: "Prefeitura aprova investimento", date: "2024-07-08", content: "A prefeitura se comprometeu em doar R$ 15 mil. Precisamos dos R$ 20 mil restantes!" }
    ],
    5: [
        { title: "Já tenho meu visto aprovado!", date: "2024-07-14", content: "Visto para a Irlanda foi aprovado! Falta apenas arrecadar o restante para viajar em setembro." }
    ],
    6: [
        { title: "Fonoaudióloga recomenda urgência", date: "2024-07-19", content: "A especialista confirmou que a prótese é essencial para sua saúde auditiva e qualidade de vida." }
    ],
    7: [
        { title: "Novo espaço já está alugado!", date: "2024-07-18", content: "Conseguimos um local maior e melhor para as oficinas. Agora precisamos dos materiais!" },
        { title: "Professores de arte já estão confirmados", date: "2024-07-10", content: "Contratamos 2 mestres em artes plásticas com experiência em educação comunitária." }
    ]
};

// SVGs para cada categoria
const categoryIcons = {
    saude: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#ff6b6b" width="100" height="100"/><g fill="white"><path d="M50 20c-16.5 0-30 13.5-30 30s13.5 30 30 30 30-13.5 30-30-13.5-30-30-30zm0 50c-11 0-20-9-20-20s9-20 20-20 20 9 20 20-9 20-20 20z"/><rect x="47" y="35" width="6" height="30" fill="white"/><rect x="35" y="47" width="30" height="6" fill="white"/></g></svg>',
    educacao: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#4ecdc4" width="100" height="100"/><g fill="white"><path d="M50 20l-30 15v20c0 15 30 25 30 25s30-10 30-25V35l-30-15z"/><path d="M50 40l20 10v15c0 8-20 15-20 15s-20-7-20-15V50l20-10z"/></g></svg>',
    moradia: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#95a3a6" width="100" height="100"/><g fill="white"><path d="M50 20l-35 25v50h70V45L50 20z"/><rect x="30" y="55" width="12" height="15" fill="white"/><rect x="58" y="55" width="12" height="15" fill="white"/><polygon points="45,30 55,30 50,25" fill="white"/></g></svg>',
    emergencia: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#e74c3c" width="100" height="100"/><g fill="white"><path d="M50 15c-19.3 0-35 15.7-35 35s15.7 35 35 35 35-15.7 35-35-15.7-35-35-35zm0 60c-13.8 0-25-11.2-25-25s11.2-25 25-25 25 11.2 25 25-11.2 25-25 25z"/><circle cx="50" cy="50" r="15" fill="#e74c3c"/><rect x="48" y="40" width="4" height="20" fill="white"/><rect x="40" y="48" width="20" height="4" fill="white"/></g></svg>',
    negocios: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#3498db" width="100" height="100"/><g fill="white"><path d="M25 45h15v30H25zm30-10h15v40H55zm30-5h15v45H85z"/><line x1="20" y1="75" x2="80" y2="75" stroke="white" stroke-width="2"/></g></svg>',
    viagem: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#f39c12" width="100" height="100"/><g fill="white"><path d="M30 50c0-8.3 6.7-15 15-15h10c8.3 0 15 6.7 15 15v20H30V50z"/><polygon points="35,45 45,30 55,45"/><path d="M65 60h10v15H65z"/></g></svg>',
    outro: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect fill="#9b59b6" width="100" height="100"/><g fill="white"><circle cx="50" cy="50" r="25"/><circle cx="50" cy="50" r="20" fill="#9b59b6"/><circle cx="40" cy="40" r="3" fill="white"/><circle cx="60" cy="40" r="3" fill="white"/><path d="M40 55 Q50 65 60 55" stroke="white" stroke-width="2" fill="none"/></g></svg>'
};

// Campanhas de exemplo
const sampleCampaigns = [
    {
        id: 1,
        title: "Cirurgia de Hérnia Inguinal - João Silva",
        description: "Meu filho João de 8 anos foi diagnosticado com hérnia inguinal e precisa passar por cirurgia corretiva urgente. A cirurgia está marcada para agosto de 2024. Infelizmente, não temos cobertura total do plano de saúde e precisamos complementar os custos médicos, anestésico e internação. João é muito corajoso e queremos dar a ele o melhor atendimento médico possível. Qualquer valor ajuda a realizar essa cirurgia que vai melhorar a qualidade de vida do nosso filho.",
        targetAmount: 8500,
        currentAmount: 6240,
        category: "saude",
        organizer: "Maria Silva",
        email: "maria.silva@email.com",
        createdDate: "2024-07-12",
        deadline: "2024-08-25",
        image: "saude",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#fff5f7" width="400" height="300"/><rect x="60" y="80" width="280" height="140" fill="#fff" stroke="#e0e0e0" stroke-width="2" rx="10"/><circle cx="120" cy="130" r="35" fill="#f4a460"/><path d="M100 150 Q120 165 140 155" fill="#fdbcb4" stroke="#fdbcb4" stroke-width="2"/><circle cx="140" cy="120" r="5" fill="#333"/><circle cx="150" cy="120" r="5" fill="#333"/><path d="M160 180 L160 240 M180 185 L180 240" stroke="#7dd3c0" stroke-width="8"/><path d="M140 220 Q160 215 180 220" stroke="#666" stroke-width="3" fill="none"/><g fill="#27ae60"><polygon points="260,140 280,120 290,145 275,155"/><polygon points="300,160 315,150 320,170 310,175"/><text x="310" y="135" font-size="20">✓</text></g></svg>',
        supporters: [
            { name: "Francisco Costa", amount: 500, date: "2024-07-19" },
            { name: "Anônimo", amount: 250, date: "2024-07-19" },
            { name: "Ana Beatriz", amount: 1000, date: "2024-07-18" },
            { name: "Anônimo", amount: 200, date: "2024-07-18" },
            { name: "Pedro Oliveira", amount: 750, date: "2024-07-17" },
            { name: "Carla Souza", amount: 500, date: "2024-07-17" },
            { name: "Roberto Mendes", amount: 1500, date: "2024-07-16" },
            { name: "Anônimo", amount: 300, date: "2024-07-16" },
            { name: "Juliana Ferreira", amount: 100, date: "2024-07-15" },
            { name: "Anônimo", amount: 140, date: "2024-07-15" },
            { name: "Dra. Cristina Oliveira", amount: 250, date: "2024-07-14" },
            { name: "Enfermeiro Paulo", amount: 180, date: "2024-07-14" },
            { name: "Anônimo", amount: 320, date: "2024-07-13" },
            { name: "Tia Débora", amount: 450, date: "2024-07-13" },
            { name: "Amigo Marcelo", amount: 280, date: "2024-07-12" },
            { name: "Anônimo", amount: 175, date: "2024-07-12" },
            { name: "Vizinha Dona Lúcia", amount: 130, date: "2024-07-11" },
            { name: "Colega de Trabalho", amount: 220, date: "2024-07-11" },
            { name: "Anônimo", amount: 290, date: "2024-07-10" },
            { name: "Primo Gustavo", amount: 350, date: "2024-07-10" }
        ]
    },
    {
        id: 2,
        title: "Bolsa de Estudos ENEM - Universidade Federal",
        description: "Meu nome é Carlos Santos e sou aluno destaque da escola estadual. Passei no ENEM e fui aprovado no curso de Engenharia Civil pela Universidade Federal do Rio de Janeiro. Infelizmente, minha família não tem recursos para custear a mudança para o Rio e os gastos com aluguel, alimentação e materiais. Venho de uma família humilde, e essa bolsa de estudos é uma oportunidade única de transformar meu futuro. Estou determinado a me formar e ajudar minha família. Preciso de ajuda com os primeiros 12 meses de despesas até conseguir uma bolsa ou bolsista.",
        targetAmount: 6000,
        currentAmount: 4350,
        category: "educacao",
        organizer: "Carlos Santos",
        email: "carlos.santos@email.com",
        createdDate: "2024-07-08",
        deadline: "2024-08-30",
        image: "educacao",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#f0e8ff" width="400" height="300"/><g><circle cx="200" cy="90" r="35" fill="#f4a460"/><circle cx="185" cy="80" r="5" fill="#333"/><circle cx="215" cy="80" r="5" fill="#333"/><path d="M190 100 Q200 110 210 100" fill="#fdbcb4"/></g><polygon points="200,50 170,70 230,70" fill="#4ecdc4" stroke="#2c5aa0" stroke-width="2"/><rect x="185" y="65" width="30" height="35" fill="#2c5aa0" stroke="#2c5aa0" stroke-width="1"/><g fill="#fff" font-weight="bold"><text x="200" y="87" font-size="16" text-anchor="middle">ENEM</text></g><path d="M150 150 L150 230 M250 150 L250 230 M160 160 L240 160 M160 190 L240 190 M160 220 L240 220" stroke="#4ecdc4" stroke-width="3" fill="none" opacity="0.5"/><rect x="160" y="155" width="80" height="30" fill="#e8d5ff" stroke="#4ecdc4" stroke-width="2" rx="3"/><text x="200" y="175" font-size="12" text-anchor="middle" fill="#2c5aa0">Aprovado!</text><text x="200" y="270" font-size="16" text-anchor="middle" fill="#4ecdc4" font-weight="bold">BOLSA DE ESTUDOS</text></svg>',
        supporters: [
            { name: "Professora Andréia", amount: 300, date: "2024-07-19" },
            { name: "Anônimo", amount: 150, date: "2024-07-18" },
            { name: "Tia Andréa", amount: 500, date: "2024-07-18" },
            { name: "Anônimo", amount: 200, date: "2024-07-17" },
            { name: "Diretor da Escola", amount: 400, date: "2024-07-17" },
            { name: "Vizinha Dona Maria", amount: 250, date: "2024-07-16" },
            { name: "Primo Felipe", amount: 800, date: "2024-07-16" },
            { name: "Anônimo", amount: 100, date: "2024-07-15" },
            { name: "Tio Roberto", amount: 600, date: "2024-07-15" },
            { name: "Anônimo", amount: 50, date: "2024-07-14" },
            { name: "Professor de Matemática", amount: 180, date: "2024-07-13" },
            { name: "Coordenadora Pedagógica", amount: 220, date: "2024-07-13" },
            { name: "Anônimo", amount: 120, date: "2024-07-12" },
            { name: "Madrinha Tereza", amount: 350, date: "2024-07-12" },
            { name: "Colega da Escola", amount: 75, date: "2024-07-11" },
            { name: "Anônimo", amount: 90, date: "2024-07-11" },
            { name: "Amigo da Família", amount: 210, date: "2024-07-10" },
            { name: "Vendedor da Rua", amount: 85, date: "2024-07-10" },
            { name: "Anônimo", amount: 140, date: "2024-07-09" },
            { name: "Professora de Português", amount: 190, date: "2024-07-09" }
        ]
    },
    {
        id: 3,
        title: "Reforma Urgente - Reparos Estruturais da Casa",
        description: "Eu sou Rosana Costa, mãe de 3 filhos. Minha casa sofreu danos estruturais sérios após as chuvas do mês de junho. O teto apresenta infiltrações graves, o encanamento está danificado e há riscos de desabamento de parte da cobertura. A prefeitura já fez a vistoria e disse que a moradia está em risco. Preciso fazer reparos imediatos para proteger minha família. Tenho orçamentos de engenheiros para os reparos. Trabalho como diarista, mas não tenho recursos suficientes para esses reparos urgentes. Peço ajuda para salvar minha casa.",
        targetAmount: 12000,
        currentAmount: 7850,
        category: "moradia",
        organizer: "Rosana Costa",
        email: "rosana.costa@email.com",
        createdDate: "2024-06-28",
        deadline: "2024-09-15",
        image: "moradia",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#e8d7c3" width="400" height="300"/><polygon points="100,180 200,70 300,180" fill="#8b6f47" opacity="0.8"/><path d="M95 185 Q100 150 105 120 L100 180 Z" fill="#c70000" opacity="0.6" stroke="#8b0000" stroke-width="2"/><rect x="85" y="185" width="230" height="95" fill="#a0826d"/><rect x="110" y="210" width="45" height="50" fill="#5c4a3d"/><rect x="165" y="210" width="45" height="50" fill="#5c4a3d"/><rect x="220" y="210" width="45" height="50" fill="#5c4a3d"/><path d="M200 185 L200 235" stroke="#d4a574" stroke-width="3"/><path d="M150 190 L160 200 M160 200 L150 210" stroke="#666" stroke-width="2"/><path d="M250 190 L260 200 M260 200 L250 210" stroke="#666" stroke-width="2"/><text x="200" y="270" font-size="16" text-anchor="middle" fill="#c70000" font-weight="bold">⚠ URGENTE</text></svg>',
        supporters: [
            { name: "Vizinho Pedro", amount: 800, date: "2024-07-19" },
            { name: "Anônimo", amount: 500, date: "2024-07-19" },
            { name: "Mãe Lúcia", amount: 1500, date: "2024-07-18" },
            { name: "Anônimo", amount: 300, date: "2024-07-17" },
            { name: "Patroa da Dona Rosana", amount: 1000, date: "2024-07-17" },
            { name: "Amigo Carlos", amount: 600, date: "2024-07-16" },
            { name: "Anônimo", amount: 200, date: "2024-07-16" },
            { name: "Pastor João", amount: 750, date: "2024-07-15" },
            { name: "Anônimo", amount: 250, date: "2024-07-15" },
            { name: "Tia Samanta", amount: 400, date: "2024-07-14" },
            { name: "Anônimo", amount: 150, date: "2024-07-13" },
            { name: "Compadre Paulo", amount: 350, date: "2024-07-12" },
            { name: "Encanador João", amount: 280, date: "2024-07-12" },
            { name: "Anônimo", amount: 175, date: "2024-07-11" },
            { name: "Tia Juliana", amount: 320, date: "2024-07-11" },
            { name: "Meu Chefe", amount: 500, date: "2024-07-10" },
            { name: "Anônimo", amount: 225, date: "2024-07-10" },
            { name: "Pedreiro Marcelo", amount: 290, date: "2024-07-09" },
            { name: "Amiga Fernanda", amount: 180, date: "2024-07-09" },
            { name: "Anônimo", amount: 140, date: "2024-07-08" }
        ]
    },
    {
        id: 4,
        title: "Equipamento de Tomografia - Clínica Comunitária",
        description: "Somos uma clínica comunitária que atende mais de 5 mil pacientes por mês em uma região de vulnerabilidade social. Precisamos adquirir um tomógrafo para diagnosticar tumores, traumas, doenças neurológicas e cardíacas. Atualmente, temos que encaminhar os pacientes para clínicas privadas, deixando muitos sem acesso a esse exame essencial. O equipamento custa R$ 35 mil, mas conseguimos uma doação de R$ 15 mil. Precisamos de R$ 20 mil para completar a compra e instalação. Isso vai salvar muitas vidas.",
        targetAmount: 20000,
        currentAmount: 14500,
        category: "emergencia",
        organizer: "Dr. Roberto Silva",
        email: "dr.roberto@clinicacomunitaria.com",
        createdDate: "2024-07-02",
        deadline: "2024-08-28",
        image: "emergencia",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#ffe8e8" width="400" height="300"/><g><rect x="80" y="60" width="120" height="140" fill="#e8e8e8" stroke="#666" stroke-width="2" rx="8"/><rect x="90" y="75" width="100" height="50" fill="#4a90e2"/><circle cx="140" cy="110" r="8" fill="#fff"/><rect x="95" y="130" width="90" height="20" fill="#f39c12"/><circle cx="105" cy="140" r="4" fill="#333"/><circle cx="125" cy="140" r="4" fill="#333"/><circle cx="145" cy="140" r="4" fill="#333"/><circle cx="165" cy="140" r="4" fill="#333"/><text x="140" y="165" font-size="12" text-anchor="middle" fill="#333">DESFIBRILADOR</text></g><g><rect x="220" y="80" width="100" height="120" fill="#f5f5f5" stroke="#999" stroke-width="2" rx="10"/><circle cx="270" cy="100" r="20" fill="#9b59b6" opacity="0.3"/><circle cx="270" cy="100" r="15" fill="#fff" stroke="#9b59b6" stroke-width="2"/><circle cx="265" cy="98" r="3" fill="#9b59b6"/><circle cx="275" cy="98" r="3" fill="#9b59b6"/><path d="M270 105 Q268 112 270 118" stroke="#9b59b6" stroke-width="2" fill="none"/><text x="270" y="160" font-size="11" text-anchor="middle" fill="#333">PRÓTESE</text></g><text x="200" y="270" font-size="14" text-anchor="middle" fill="#e74c3c" font-weight="bold">Equipamentos Médicos Essenciais</text></svg>',
        supporters: [
            { name: "Prefeitura Municipal", amount: 2000, date: "2024-07-19" },
            { name: "Anônimo", amount: 500, date: "2024-07-19" },
            { name: "Dra. Fernanda Cardoso", amount: 1500, date: "2024-07-18" },
            { name: "Anônimo", amount: 800, date: "2024-07-18" },
            { name: "Instituto de Saúde", amount: 3000, date: "2024-07-17" },
            { name: "Paciente Grato", amount: 300, date: "2024-07-16" },
            { name: "Anônimo", amount: 200, date: "2024-07-16" },
            { name: "Rotary Club Local", amount: 2500, date: "2024-07-15" },
            { name: "Anônimo", amount: 1000, date: "2024-07-15" },
            { name: "Enfermeira Cristina", amount: 250, date: "2024-07-14" },
            { name: "Anônimo", amount: 450, date: "2024-07-14" },
            { name: "Dr. Marcelo Costa", amount: 1500, date: "2024-07-13" },
            { name: "Farmacêutica Marisa", amount: 350, date: "2024-07-13" },
            { name: "Anônimo", amount: 180, date: "2024-07-12" },
            { name: "Técnico de Saúde", amount: 220, date: "2024-07-12" },
            { name: "Médico Voluntário", amount: 400, date: "2024-07-11" },
            { name: "Anônimo", amount: 150, date: "2024-07-11" },
            { name: "Doadora Anônima", amount: 600, date: "2024-07-10" },
            { name: "Enfermeiro João", amount: 280, date: "2024-07-10" },
            { name: "Anônimo", amount: 120, date: "2024-07-09" }
        ]
    },
    {
        id: 6,
        title: "Viagem para Intercâmbio - Programa de Idioma na Irlanda",
        description: "Meu nome é Sofia e sempre sonhei em fazer um intercâmbio para aperfeiçoar meu inglês e crescer profissionalmente. Consegui passar na seleção de um programa renomado de intercâmbio na Irlanda pelo período de 6 meses. O programa inclui aulas intensivas de inglês, hospedagem em casa de família e experiência cultural única. O custo total é R$ 18 mil (passagem, programa, hospedagem e documentação). Meus pais trabalham muito mas não conseguem arcar com essa despesa sozinhos. Sou aluna dedicada e essa oportunidade vai transformar meu futuro profissional.",
        targetAmount: 18000,
        currentAmount: 9500,
        category: "viagem",
        organizer: "Sofia Ribeiro",
        email: "sofia.ribeiro@email.com",
        createdDate: "2024-07-10",
        deadline: "2024-08-20",
        image: "viagem",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#fff3e0" width="400" height="300"/><g fill="#f39c12" opacity="0.9"><rect x="140" y="20" width="120" height="120" rx="8"/></g><circle cx="170" cy="80" r="35" fill="#f4a460"/><path d="M160 100 Q170 115 180 110" fill="#fdbcb4"/><circle cx="160" cy="70" r="4" fill="#333"/><circle cx="180" cy="70" r="4" fill="#333"/><path d="M150 140 L150 180 M190 140 L190 180 M160 180 L160 200 M180 180 L180 200" stroke="#4ecdc4" stroke-width="6"/><g fill="#27ae60"><rect x="80" y="160" width="50" height="80"/><polygon points="105,160 95,140 115,140"/></g><g fill="#c70000"><polygon points="200,160 220,140 240,160"/></g><text x="200" y="270" font-size="16" text-anchor="middle" fill="#f39c12" font-weight="bold">INTERCÂMBIO INTERNACIONAL</text></svg>',
        supporters: [
            { name: "Avó Filomena", amount: 2000, date: "2024-07-19" },
            { name: "Anônimo", amount: 500, date: "2024-07-18" },
            { name: "Primo Educado", amount: 1000, date: "2024-07-17" },
            { name: "Anônimo", amount: 300, date: "2024-07-16" },
            { name: "Madrinha Patricia", amount: 1500, date: "2024-07-15" },
            { name: "Tio Bruno", amount: 1200, date: "2024-07-14" },
            { name: "Anônimo", amount: 250, date: "2024-07-13" },
            { name: "Professor de Inglês", amount: 750, date: "2024-07-12" },
            { name: "Coordenadora da Escola", amount: 300, date: "2024-07-12" },
            { name: "Anônimo", amount: 150, date: "2024-07-11" },
            { name: "Colega de Classe", amount: 80, date: "2024-07-11" },
            { name: "Dentista da Família", amount: 200, date: "2024-07-10" },
            { name: "Anônimo", amount: 120, date: "2024-07-10" },
            { name: "Amiga Marina", amount: 180, date: "2024-07-09" },
            { name: "Vizinha Dona Lourdes", amount: 140, date: "2024-07-08" }
        ]
    },
    {
        id: 5,
        title: "Prótese Auditiva - Recuperando a Audição aos 62 Anos",
        description: "Meu nome é Joaquim e aos 62 anos estou com dificuldade auditiva severa nos dois ouvidos. Isso me afastou do trabalho e prejudicou muito minha qualidade de vida e relacionamentos. Um otorrinolaringologista recomendou uma prótese auditiva digital de última geração que custa R$ 12 mil o par. Tenho aposentadoria pequena e essa é uma despesa que não consegui economizar. Quero voltar a ouvir meus netos, conversar com minha esposa e retomar minha participação na comunidade.",
        targetAmount: 12000,
        currentAmount: 5800,
        category: "saude",
        organizer: "Joaquim Oliveira",
        email: "joaquim.oliveira@email.com",
        createdDate: "2024-07-05",
        deadline: "2024-09-05",
        image: "saude",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#f3e5f5" width="400" height="300"/><circle cx="200" cy="120" r="40" fill="#f4a460"/><circle cx="180" cy="115" r="5" fill="#333"/><circle cx="220" cy="115" r="5" fill="#333"/><path d="M190 135 Q200 140 210 135" fill="none" stroke="#333" stroke-width="2"/><g fill="#ff6b6b"><path d="M150 160 L140 180 L150 200 L170 180 Z"/><path d="M250 160 L260 180 L250 200 L230 180 Z"/><path d="M140 185 Q200 195 260 185" stroke="#9b59b6" stroke-width="4" fill="none"/></g><path d="M160 200 L160 250" stroke="#9b59b6" stroke-width="5"/><path d="M240 200 L240 250" stroke="#9b59b6" stroke-width="5"/><g fill="#9b59b6" opacity="0.3"><circle cx="160" cy="230" r="12"/><circle cx="240" cy="230" r="12"/></g><text x="200" y="275" font-size="16" text-anchor="middle" fill="#9b59b6" font-weight="bold">PRÓTESE AUDITIVA</text></svg>',
        supporters: [
            { name: "Filha Marisa", amount: 1500, date: "2024-07-19" },
            { name: "Anônimo", amount: 200, date: "2024-07-18" },
            { name: "Neto Lucas", amount: 500, date: "2024-07-17" },
            { name: "Amigo Pedro", amount: 800, date: "2024-07-16" },
            { name: "Vizinha Dona Zilda", amount: 300, date: "2024-07-15" },
            { name: "Anônimo", amount: 150, date: "2024-07-14" },
            { name: "Sobrinha Fernanda", amount: 400, date: "2024-07-13" },
            { name: "Anônimo", amount: 100, date: "2024-07-12" },
            { name: "Amiga do Rosário", amount: 350, date: "2024-07-11" },
            { name: "Anônimo", amount: 200, date: "2024-07-10" },
            { name: "Neta Beatriz", amount: 250, date: "2024-07-09" },
            { name: "Primo Ronaldo", amount: 180, date: "2024-07-09" },
            { name: "Anônimo", amount: 120, date: "2024-07-08" },
            { name: "Fonoaudióloga Silvia", amount: 300, date: "2024-07-07" },
            { name: "Compadre Nilson", amount: 250, date: "2024-07-06" }
        ]
    },
    {
        id: 7,
        title: "Projeto Social - Oficinas de Arte para Crianças em Comunidade Carente",
        description: "Somos uma ONG que trabalha há 8 anos com crianças em situação de risco em uma favela da zona norte. Queremos expandir nosso programa de oficinas de arte (pintura, escultura, cerâmica, fotografia) para atender 200 crianças de 7 a 16 anos. As oficinas retiram as crianças das ruas e as dão esperança através da criatividade. Precisamos de R$ 15 mil para comprar materiais, alugar um espaço maior e pagar 2 professores de arte em período integral por 12 meses.",
        targetAmount: 15000,
        currentAmount: 8900,
        category: "outro",
        organizer: "ONG Cores do Amanhã",
        email: "contato@coresdeamanha.org",
        createdDate: "2024-07-03",
        deadline: "2024-09-20",
        image: "outro",
        photo: '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect fill="#fce4ec" width="400" height="300"/><g><circle cx="80" cy="100" r="25" fill="#ff6b6b"/><text x="80" y="108" font-size="20" text-anchor="middle" fill="white">♪</text></g><g><circle cx="160" cy="80" r="25" fill="#f39c12"/><text x="160" y="88" font-size="20" text-anchor="middle" fill="white">✏</text></g><g><circle cx="240" cy="100" r="25" fill="#4ecdc4"/><text x="240" y="108" font-size="20" text-anchor="middle" fill="white">🎨</text></g><g><circle cx="320" cy="85" r="25" fill="#27ae60"/><text x="320" y="93" font-size="20" text-anchor="middle" fill="white">✨</text></g><rect x="60" y="140" width="280" height="120" fill="#e8d5ff" stroke="#9b59b6" stroke-width="3" rx="10"/><g fill="white" font-size="14" text-anchor="middle"><text x="100" y="190">Pintura</text><text x="200" y="190">Escultura</text><text x="300" y="190">Cerâmica</text><text x="100" y="220">Fotografia</text><text x="200" y="220">Artes Cênicas</text><text x="300" y="220">Criatividade</text></g><text x="200" y="280" font-size="16" text-anchor="middle" fill="#9b59b6" font-weight="bold">OFICINAS COMUNITÁRIAS</text></svg>',
        supporters: [
            { name: "Fundação Bradesco", amount: 3000, date: "2024-07-19" },
            { name: "Anônimo", amount: 500, date: "2024-07-19" },
            { name: "Prefeitura Local", amount: 2000, date: "2024-07-18" },
            { name: "Pintor Renato", amount: 200, date: "2024-07-17" },
            { name: "Artesã Maria", amount: 300, date: "2024-07-16" },
            { name: "Anônimo", amount: 150, date: "2024-07-15" },
            { name: "Empresa de Consultoria", amount: 1000, date: "2024-07-14" },
            { name: "Família Silva", amount: 750, date: "2024-07-13" },
            { name: "Anônimo", amount: 100, date: "2024-07-12" },
            { name: "Professor de Arte", amount: 180, date: "2024-07-11" },
            { name: "Dono de Galeria", amount: 350, date: "2024-07-11" },
            { name: "Anônimo", amount: 120, date: "2024-07-10" },
            { name: "Poeta Voluntário", amount: 200, date: "2024-07-09" },
            { name: "Músico Comunitário", amount: 250, date: "2024-07-08" },
            { name: "Anônimo", amount: 80, date: "2024-07-07" }
        ]
    }
];

// Inicializar campanhas no localStorage
function initializeCampaigns() {
    if (!localStorage.getItem(STORAGE_KEY)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleCampaigns));
    }
}

// Obter todas as campanhas
function getAllCampaigns() {
    initializeCampaigns();
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

// Obter campanha por ID
function getCampaignById(id) {
    const campaigns = getAllCampaigns();
    return campaigns.find(c => c.id === parseInt(id));
}

// Salvar novas campanhas
function saveCampaign(campaign) {
    const campaigns = getAllCampaigns();
    campaign.id = Math.max(...campaigns.map(c => c.id), 0) + 1;
    campaign.currentAmount = 0;
    campaign.supporters = [];
    campaigns.push(campaign);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
    return campaign;
}

// Atualizar campanha
function updateCampaign(updatedCampaign) {
    const campaigns = getAllCampaigns();
    const index = campaigns.findIndex(c => c.id === updatedCampaign.id);
    if (index !== -1) {
        campaigns[index] = updatedCampaign;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
    }
}

// Formatar moeda brasileira
function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

// Calcular dias restantes
function getDaysRemaining(deadline) {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diff = deadlineDate - today;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// Calcular porcentagem
function getPercentage(current, target) {
    if (target === 0) return 0;
    return Math.round((current / target) * 100);
}

// Categorias em português
const categoryNames = {
    saude: "Saúde",
    educacao: "Educação",
    moradia: "Moradia",
    emergencia: "Emergência",
    negocios: "Negócios",
    viagem: "Viagem",
    outro: "Outro"
};

// Criar card de campanha
function createCampaignCard(campaign) {
    const percentage = getPercentage(campaign.currentAmount, campaign.targetAmount);
    const daysLeft = getDaysRemaining(campaign.deadline);
    const metadata = campaignMetadata[campaign.id] || { verified: true, rating: 4.7, updates: 2, views: 0 };
    
    // Calcular velocidade de captação (dias para atingir 50% do goal)
    const captationDays = Math.max(1, getDaysRemaining(campaign.createdDate) - getDaysRemaining(campaign.deadline));
    const dailyRate = campaign.currentAmount / Math.max(1, captationDays);
    const pace = dailyRate > 0 ? '⚡ Rápido' : '• Normal';
    
    const card = document.createElement('div');
    card.className = 'campaign-card';
    card.onclick = () => {
        window.location.href = `detalhes.html?id=${campaign.id}`;
    };
    
    // Usa a imagem enviada pelo usuário (Base64) se existir; senão cai no ícone SVG padrão da categoria
    const imageHTML = campaign.uploadedPhoto
        ? `<img src="${campaign.uploadedPhoto}" alt="${campaign.title}" style="width:100%; height:100%; object-fit:cover;">`
        : (categoryIcons[campaign.category] || categoryIcons.outro);
    
    card.innerHTML = `
        <div class="campaign-image">${imageHTML}</div>
        <div class="campaign-body">
            <h3 class="campaign-title">${campaign.title}</h3>
            <p class="campaign-description">${campaign.description.substring(0, 80)}...</p>
            <div style="display: flex; gap: 0.5rem; margin-bottom: 1rem; flex-wrap: wrap;">
                <span class="campaign-category">${categoryNames[campaign.category]}</span>
                <span style="font-size: 0.8rem; color: var(--gold-dark); font-weight: bold; font-family: var(--font-mono);">⭐ ${metadata.rating}</span>
                ${percentage >= 80 ? '<span style="font-size: 0.75rem; color: var(--stamp); background: rgba(61,122,92,0.12); border: 1px solid var(--stamp); padding: 0.3rem 0.7rem; border-radius: 3px; font-weight: bold; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.03em;">🎯 quase lá</span>' : ''}
            </div>
            <div class="campaign-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${percentage}%"></div>
                </div>
                <div class="progress-info">
                    <span class="current-amount">${formatBRL(campaign.currentAmount)}</span>
                    <span class="target-amount">de ${formatBRL(campaign.targetAmount)}</span>
                </div>
            </div>
            <div style="font-size: 0.9rem; color: var(--ink-soft); margin-bottom: 0.8rem;">
                <div>${percentage}% arrecadado</div>
                <div>${campaign.supporters.length} apoiadores • ${daysLeft > 0 ? daysLeft + ' dias' : '⏱️ Finalizado'}</div>
                <div style="font-size: 0.8rem; color: var(--ink-faint); margin-top: 0.3rem;">👁️ ${metadata.views} visualizações</div>
            </div>
            <p class="campaign-organizer">por <strong>${campaign.organizer}</strong></p>
        </div>
    `;
    
    return card;
}

// Carregar campanhas em destaque
function loadFeaturedCampaigns() {
    const container = document.getElementById('campaignsContainer');
    if (!container) return;
    
    const campaigns = getAllCampaigns().slice(0, 3);
    container.innerHTML = '';
    campaigns.forEach(campaign => {
        container.appendChild(createCampaignCard(campaign));
    });
}

// Carregar todas as campanhas
function loadAllCampaigns() {
    const container = document.getElementById('allCampaigns');
    if (!container) return;
    
    const campaigns = getAllCampaigns();
    container.innerHTML = '';
    campaigns.forEach(campaign => {
        container.appendChild(createCampaignCard(campaign));
    });
}

// Filtrar campanhas
function filterCampaigns() {
    const searchTerm = document.getElementById('searchInput')?.value?.toLowerCase() || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const sortBy = document.getElementById('sortFilter')?.value || 'recentes';
    
    let campaigns = getAllCampaigns();
    
    // Filtrar por busca
    if (searchTerm) {
        campaigns = campaigns.filter(c => 
            c.title.toLowerCase().includes(searchTerm) ||
            c.description.toLowerCase().includes(searchTerm)
        );
    }
    
    // Filtrar por categoria
    if (category) {
        campaigns = campaigns.filter(c => c.category === category);
    }
    
    // Ordenar
    if (sortBy === 'recentes') {
        campaigns.sort((a, b) => new Date(b.createdDate) - new Date(a.createdDate));
    } else if (sortBy === 'populares') {
        campaigns.sort((a, b) => b.supporters.length - a.supporters.length);
    } else if (sortBy === 'proximas') {
        campaigns.sort((a, b) => {
            const percentA = getPercentage(b.currentAmount, b.targetAmount);
            const percentB = getPercentage(a.currentAmount, a.targetAmount);
            return percentB - percentA;
        });
    }
    
    // Renderizar
    const container = document.getElementById('allCampaigns');
    container.innerHTML = '';
    
    if (campaigns.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">Nenhuma campanha encontrada.</p>';
    } else {
        campaigns.forEach(campaign => {
            container.appendChild(createCampaignCard(campaign));
        });
    }
}

// Criar nova campanha
function handleCreateCampaign(e) {
    e.preventDefault();
    
    const category = document.getElementById('category').value;
    const imageInput = document.getElementById('image');
    const imageFile = imageInput.files && imageInput.files[0];

    const formData = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        targetAmount: parseFloat(document.getElementById('targetAmount').value),
        deadline: document.getElementById('deadline').value,
        category: category,
        organizer: document.getElementById('organizer').value,
        email: document.getElementById('email').value,
        image: category,
        createdDate: new Date().toISOString().split('T')[0]
    };

    // Se o usuário escolheu uma imagem, converte para Base64 e salva junto da campanha
    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(ev) {
            formData.uploadedPhoto = ev.target.result; // imagem real, em vez do ícone SVG
            saveCampaign(formData);
            alert('✅ Vaquinha criada com sucesso!\nAgora você pode compartilhá-la com seus amigos.');
            window.location.href = 'campanhas.html';
        };
        reader.onerror = function() {
            // Se der erro na leitura, cria a campanha mesmo assim sem a foto
            saveCampaign(formData);
            alert('✅ Vaquinha criada com sucesso! (não foi possível salvar a imagem)');
            window.location.href = 'campanhas.html';
        };
        reader.readAsDataURL(imageFile);
    } else {
        saveCampaign(formData);
        alert('✅ Vaquinha criada com sucesso!\nAgora você pode compartilhá-la com seus amigos.');
        window.location.href = 'campanhas.html';
    }
}

// Carregar detalhes da campanha
function loadCampaignDetails() {
    const params = new URLSearchParams(window.location.search);
    const campaignId = params.get('id');
    
    if (!campaignId) {
        window.location.href = 'campanhas.html';
        return;
    }
    
    const campaign = getCampaignById(campaignId);
    const metadata = campaignMetadata[campaign.id] || { verified: true, rating: 4.7, updates: 2, views: 0 };
    
    if (!campaign) {
        alert('Campanha não encontrada');
        window.location.href = 'campanhas.html';
        return;
    }
    
    const percentage = getPercentage(campaign.currentAmount, campaign.targetAmount);
    const daysLeft = getDaysRemaining(campaign.deadline);
    
    // Preencher informações
    document.getElementById('campaignTitle').textContent = campaign.title;
    
    // Mostrar badge de verificação
    if (metadata.verified) {
        document.getElementById('verifiedBadge').style.display = 'inline-block';
    }
    
    // Mostrar rating
    document.getElementById('ratingBadge').innerHTML = `<strong>⭐ ${metadata.rating}</strong> (${sampleComments[campaign.id]?.length || 0} avaliações)`;
    
    // Adicionar foto/imagem (prioridade: imagem enviada pelo usuário > SVG de exemplo > ícone da categoria)
    const campaignImageElement = document.getElementById('campaignImage');
    campaignImageElement.style.width = '100%';
    campaignImageElement.style.minHeight = '350px';
    campaignImageElement.style.borderRadius = '2px';

    if (campaign.uploadedPhoto) {
        campaignImageElement.innerHTML = `<img src="${campaign.uploadedPhoto}" alt="${campaign.title}" style="width:100%; height:100%; min-height:350px; object-fit:cover; border-radius:2px;">`;
    } else if (campaign.photo) {
        campaignImageElement.innerHTML = campaign.photo;
    } else {
        const svgIcon = categoryIcons[campaign.category] || categoryIcons.outro;
        campaignImageElement.innerHTML = svgIcon;
    }
    
    document.getElementById('campaignDescription').textContent = campaign.description;
    document.getElementById('campaignCategory').textContent = categoryNames[campaign.category];
    document.getElementById('campaignOrganizer').textContent = `👤 por ${campaign.organizer} • Email: ${campaign.email}`;
    
    document.getElementById('currentAmount').textContent = campaign.currentAmount.toFixed(2);
    document.getElementById('targetAmount').textContent = campaign.targetAmount.toFixed(2);
    document.getElementById('progressFill').style.width = percentage + '%';
    document.getElementById('percentage').textContent = percentage;
    document.getElementById('daysLeft').textContent = daysLeft > 0 ? daysLeft : '⏱️ Finalizado';
    document.getElementById('supporters').textContent = campaign.supporters.length;
    
    document.getElementById('deadlineDate').textContent = new Date(campaign.deadline).toLocaleDateString('pt-BR');
    document.getElementById('creatorName').textContent = campaign.organizer;
    document.getElementById('categoryName').textContent = categoryNames[campaign.category];
    document.getElementById('viewsCount').textContent = metadata.views + ' visualizações';
    
    // Carregar reputação
    const reputationHTML = `
        <div style="margin: 0.5rem 0;">
            <div style="font-size: 1.3rem;">⭐ ${metadata.rating}</div>
            <div style="color: var(--ink-soft); font-size: 0.85rem;">
                ${sampleComments[campaign.id]?.length || 0} comentários positivos
            </div>
        </div>
    `;
    const reputationElem = document.getElementById('reputationInfo');
    if (reputationElem) {
        reputationElem.innerHTML = reputationHTML;
    }
    
    // Carregar atualizações
    const updates = campaignUpdates[campaign.id] || [];
    if (updates.length > 0) {
        const updatesSection = document.getElementById('updatesSection');
        updatesSection.style.display = 'block';
        const updatesList = document.getElementById('updatesList');
        updatesList.innerHTML = '';
        updates.forEach(update => {
            const div = document.createElement('div');
            div.style.marginBottom = '1rem';
            div.innerHTML = `
                <div style="font-weight: bold; color: var(--gold-dark); font-family: var(--font-head);">${update.title}</div>
                <div style="font-size: 0.85rem; color: var(--ink-soft); margin: 0.3rem 0;">${update.date}</div>
                <div style="font-size: 0.95rem; margin-top: 0.5rem;">${update.content}</div>
            `;
            updatesList.appendChild(div);
        });
    }
    
    // Carregar apoiadores
    const supportersList = document.getElementById('supporters-list');
    supportersList.innerHTML = '';
    
    if (campaign.supporters.length === 0) {
        supportersList.innerHTML = '<p style="color: var(--ink-faint); text-align: center; padding: 2rem;">Ainda não há apoiadores. Seja o primeiro!</p>';
    } else {
        campaign.supporters.forEach(supporter => {
            const div = document.createElement('div');
            div.className = 'supporter';
            div.innerHTML = `
                <div class="supporter-name">${supporter.name}</div>
                <div class="supporter-amount">${formatBRL(supporter.amount)}</div>
                <div class="supporter-date">${new Date(supporter.date).toLocaleDateString('pt-BR')}</div>
            `;
            supportersList.appendChild(div);
        });
    }
    
    // Carregar comentários
    const comments = sampleComments[campaign.id] || [];
    if (comments.length > 0) {
        const commentsList = document.getElementById('commentsList');
        commentsList.innerHTML = '';
        comments.forEach(comment => {
            const div = document.createElement('div');
            div.style.cssText = 'background: var(--card); padding: 1rem; border-radius: 8px; border: 1px solid var(--card-edge); border-left: 4px solid var(--gold);';
            div.innerHTML = `
                <div style="font-weight: bold; color: var(--ink);">${comment.author}</div>
                <div style="font-size: 0.85rem; color: var(--ink-faint); margin: 0.3rem 0;">${comment.date} • ${comment.helpful} pessoas acharam útil</div>
                <div style="color: var(--ink-soft); margin-top: 0.5rem;">${comment.text}</div>
            `;
            commentsList.appendChild(div);
        });
    }
}

// Definir valor de doação
function setDonationAmount(amount) {
    document.getElementById('customAmount').value = amount;
}

// Gerar QR Code PIX para o valor escolhido
function generatePix() {
    const amount = parseFloat(document.getElementById('customAmount').value);

    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido');
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const campaignId = params.get('id');
    const campaign = getCampaignById(campaignId);

    const payload = generatePixPayload({
        pixKey: PIX_KEY,
        amount: amount,
        merchantName: 'VAKINHA VK',
        merchantCity: 'SAO PAULO',
        description: campaign.title,
        txid: 'VAQ' + campaign.id
    });

    document.getElementById('pixCode').value = payload;

    const qrContainer = document.getElementById('qrcodeContainer');
    qrContainer.innerHTML = '';
    new QRCode(qrContainer, {
        text: payload,
        width: 220,
        height: 220,
        colorDark: '#23303D',
        colorLight: '#ffffff'
    });

    document.getElementById('pixAmountLabel').textContent = formatBRL(amount);
    document.getElementById('pixSection').style.display = 'block';
    document.getElementById('pixSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Copiar o código PIX "copia e cola"
function copyPixCode() {
    const code = document.getElementById('pixCode');
    code.select();
    code.setSelectionRange(0, 99999);
    navigator.clipboard.writeText(code.value).then(() => {
        alert('✅ Código PIX copiado! Cole no app do seu banco para pagar.');
    });
}

// Confirmar que o pagamento PIX foi feito e registrar o apoio
function confirmPixDonation() {
    submitDonation();
    document.getElementById('pixSection').style.display = 'none';
}

// Enviar doação (registra o apoiador após o pagamento)
function submitDonation() {
    const amount = parseFloat(document.getElementById('customAmount').value);
    
    if (isNaN(amount) || amount <= 0) {
        alert('Por favor, insira um valor válido');
        return;
    }
    
    const params = new URLSearchParams(window.location.search);
    const campaignId = params.get('id');
    const campaign = getCampaignById(campaignId);
    
    campaign.currentAmount += amount;
    campaign.supporters.unshift({
        name: 'Anônimo',
        amount: amount,
        date: new Date().toISOString().split('T')[0]
    });
    
    updateCampaign(campaign);
    
    document.getElementById('customAmount').value = '';
    document.getElementById('successModal').style.display = 'block';
    
    // Recarregar detalhes
    setTimeout(() => {
        location.reload();
    }, 2000);
}

// Fechar modal
function closeModal() {
    document.getElementById('successModal').style.display = 'none';
}

// Compartilhar
function shareOn(platform) {
    const campaignId = new URLSearchParams(window.location.search).get('id');
    const campaign = getCampaignById(campaignId);
    const url = window.location.href;
    const text = `Ajude a ${campaign.organizer} com: ${campaign.title}`;
    
    let shareUrl = '';
    
    switch(platform) {
        case 'facebook':
            shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
            break;
        case 'whatsapp':
            shareUrl = `https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}`;
            break;
        case 'twitter':
            shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
            break;
    }
    
    if (shareUrl) {
        window.open(shareUrl, '_blank');
    }
}

// Copiar link
function copyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        alert('✅ Link copiado para a área de transferência!');
    });
}

// Fechar modal ao clicar fora
window.onclick = function(event) {
    const modal = document.getElementById('successModal');
    if (modal && event.target === modal) {
        modal.style.display = 'none';
    }
};

// Inicializar na carga
document.addEventListener('DOMContentLoaded', function() {
    initializeCampaigns();
});
