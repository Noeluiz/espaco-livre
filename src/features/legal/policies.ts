export const privacy = {
  path: '/privacidade',
  title: 'Política de Privacidade',
  description:
    'Veja quais dados o EspaçoLivre usa nas solicitações de reserva e no painel do proprietário.',
  sections: [
    {
      title: 'Visitas e solicitações de reserva',
      paragraphs: [
        'Você pode explorar o catálogo sem criar conta. Para enviar uma solicitação, informe nome, e-mail, telefone, tipo de evento, datas e número de convidados. O proprietário do espaço recebe as informações para avaliar o pedido e entrar em contato. As observações são opcionais. Evite incluir documentos, informações de saúde ou dados de outras pessoas.',
        'A referência exibida ao enviar o pedido ajuda a identificar a solicitação. Guarde-a para seu atendimento. Os contatos do solicitante e o endereço detalhado do espaço ficam fora do catálogo público.',
      ],
    },
    {
      title: 'Área do proprietário',
      paragraphs: [
        'O acesso usa e-mail, senha e uma sessão autenticada. O banco armazena uma versão protegida da senha. O painel permite gerenciar os próprios espaços, fotos, reservas, bloqueios e lançamentos financeiros.',
        'O catálogo exibe as informações dos espaços publicados. O mapa usa um ponto aproximado quando o proprietário autoriza sua exibição. O painel registra recebimentos e estornos informados manualmente pelo proprietário.',
      ],
    },
    {
      title: 'Armazenamento, compartilhamento e segurança',
      paragraphs: [
        'As informações e os registros de reserva ficam no banco de dados. As imagens são armazenadas em arquivos. O mapa usa dados cartográficos servidos pelo próprio EspaçoLivre. As solicitações chegam ao proprietário do espaço solicitado, que usa os dados para avaliar e atender o pedido.',
        'O sistema valida o acesso ao painel e limita a frequência de operações para proteger as contas e as solicitações. As regras de retenção, a identidade do responsável e os eventuais prestadores de hospedagem serão detalhados antes da operação comercial.',
      ],
    },
    {
      title: 'Finalidades e hipóteses de tratamento',
      paragraphs: [
        'O atendimento a uma solicitação pode envolver procedimentos preliminares a um contrato a pedido do titular. A prevenção de abuso pode ser avaliada sob legítimo interesse, após análise de necessidade e dos impactos para as pessoas. A guarda de registros pode decorrer de obrigações aplicáveis. O responsável deve confirmar as bases e os prazos de cada operação antes da abertura comercial.',
      ],
    },
  ],
};

export const terms = {
  path: '/termos-de-uso',
  title: 'Termos de Uso',
  description:
    'Entenda como funcionam as solicitações, confirmações e cancelamentos no EspaçoLivre.',
  sections: [
    {
      title: 'Catálogo e solicitações',
      paragraphs: [
        'O EspaçoLivre ajuda a encontrar espaços e a encaminhar pedidos aos proprietários. Informe dados corretos e verifique capacidade, comodidades e regras do local. Espaços identificados como demonstração são fictícios.',
        'O calendário mostra a disponibilidade conhecida no momento da consulta. Enviar um pedido gera uma referência para acompanhamento. A confirmação depende da resposta do proprietário e da disponibilidade na ocasião.',
      ],
    },
    {
      title: 'Responsabilidades do proprietário',
      paragraphs: [
        'O proprietário responde pela atualização do anúncio, pela autorização para publicar fotos, pelas regras do local e pelo atendimento às solicitações recebidas. Use os dados dos solicitantes para atender o pedido e mantenha o acesso à conta protegido.',
      ],
    },
    {
      title: 'Cancelamentos e pagamentos',
      paragraphs: [
        'Converse com o proprietário para alterar ou cancelar uma solicitação. O painel registra cancelamentos e mantém o histórico da reserva. Condições de cancelamento, reembolso e eventuais encargos dependem do acordo aplicável e dos direitos previstos em lei.',
        'O sistema atual permite ao proprietário registrar manualmente recebimentos e estornos. A combinação e a execução do pagamento ocorrem fora da aplicação.',
      ],
    },
  ],
};

export const cookies = {
  path: '/politica-de-cookies',
  title: 'Política de Cookies',
  description:
    'Saiba quando o EspaçoLivre usa o cookie de sessão e como encerrar o acesso.',
  sections: [
    {
      title: 'Cookie essencial de sessão',
      paragraphs: [
        'Ao entrar na área do proprietário, o EspaçoLivre grava um cookie próprio para manter o acesso autenticado. Seu nome é better-auth.session_token e, sob HTTPS, recebe o prefixo __Secure-. A sessão dura até 8 horas. Use Sair para encerrá-la. Bloquear esse cookie impede o acesso ao painel.',
        'O catálogo e o formulário de solicitação funcionam sem login. A versão atual não utiliza cookies opcionais, publicidade ou rastreadores de audiência.',
      ],
    },
    {
      title: 'Mapas e armazenamento no navegador',
      paragraphs: [
        'O mapa carrega arquivos cartográficos do próprio EspaçoLivre. Seu navegador pode guardar recursos públicos no cache HTTP para acelerar próximas visitas. As prévias de arquivos e os dados em edição ficam temporariamente na página.',
      ],
    },
  ],
};

export const legalPages = [privacy, terms, cookies];
