import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Network,
  BookOpenCheck,
  Terminal,
  BarChart3,
  Server,
  Shield,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

type LabTab = 'subnet' | 'topology' | 'netops' | 'terminal' | 'data';

function parseIpv4(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const val = Number(p);
    if (val < 0 || val > 255) return null;
    num = (num << 8) | val;
  }
  return num >>> 0;
}

function formatIpv4(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

function toBinaryOctets(num: number): string {
  return [
    ((num >>> 24) & 255).toString(2).padStart(8, '0'),
    ((num >>> 16) & 255).toString(2).padStart(8, '0'),
    ((num >>> 8) & 255).toString(2).padStart(8, '0'),
    (num & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

const TOPOLOGY_NODES = [
  {
    id: 'gpon-olt',
    label: 'GPON OLT / ISP Uplink',
    rolePt: 'Concentrador Óptico FTTH & Roteamento de Borda',
    roleEn: 'FTTH Optical Concentrator & Edge Routing',
    ip: '10.100.0.1/30',
    tools: 'UNM · GeoGrid · AirGrid · WinMTR',
    status: 'ONLINE · -18.4 dBm RX',
  },
  {
    id: 'core-fw',
    label: 'Core Router / Firewall',
    rolePt: 'Segmentação VLAN, NAT, VPN & Políticas UFW/ACL',
    roleEn: 'VLAN Segmentation, NAT, VPN & UFW/ACL Policies',
    ip: '192.168.10.1/24',
    tools: 'BGP/OSPF · VLAN 802.1Q · Bitvise SSH',
    status: 'ONLINE · 0% Packet Loss',
  },
  {
    id: 'win-ad',
    label: 'Windows Server + Active Directory',
    rolePt: 'Controlador de Domínio, GPOs, DNS, DHCP & File Shares',
    roleEn: 'Domain Controller, GPOs, DNS, DHCP & File Shares',
    ip: '192.168.10.10/24',
    tools: 'Windows Server · Active Directory · PowerShell',
    status: 'ONLINE · AD Replication OK',
  },
  {
    id: 'cloud-docker',
    label: 'Linux App Host / AWS VPC',
    rolePt: 'Containers Docker, APIs REST (Python/Java/PHP) & Cloud AWS',
    roleEn: 'Docker Containers, REST APIs (Python/Java/PHP) & AWS Cloud',
    ip: '10.20.1.15/24',
    tools: 'Ubuntu Hardened · Docker · EC2 · RDS · Terraform',
    status: 'ONLINE · CI/CD Healthy',
  },
  {
    id: 'observability',
    label: 'Grafana & Zabbix NOC',
    rolePt: 'Telemetria ICMP/SNMP, Alertas SLA & Dashboards',
    roleEn: 'ICMP/SNMP Telemetry, SLA Alerts & Dashboards',
    ip: '192.168.10.25/24',
    tools: 'Grafana · Zabbix · DUDE · ITIL v4',
    status: 'ONLINE · 42 Hosts Monitored',
  },
];

const NETOPS_TOPICS = [
  {
    title: 'GPON / FTTH Optical Budget (dBm)',
    category: 'ISP & Telecom',
    descPt:
      'Referência operacional para ONUs: sinal RX ideal entre -14 dBm e -24 dBm; atenção entre -25 dBm e -27 dBm; crítico abaixo de -28 dBm (atenuação ou curvatura de fibra).',
    descEn:
      'Operational reference for ONUs: optimal RX signal between -14 dBm and -24 dBm; warning from -25 dBm to -27 dBm; critical below -28 dBm (fiber attenuation or bend).',
  },
  {
    title: 'Active Directory & Windows Server Hardening',
    category: 'SysAdmin',
    descPt:
      'Princípio do menor privilégio (RBAC por grupos de segurança), auditoria de logon, políticas de senha via GPO, segmentação de compartilhamentos SMB e backups validados.',
    descEn:
      'Principle of least privilege (RBAC via security groups), logon auditing, GPO password enforcement, segmented SMB shares, and validated backups.',
  },
  {
    title: 'Linux SSH & UFW Firewall Baseline',
    category: 'Cybersecurity',
    descPt:
      'Desabilitar login direto como root (PermitRootLogin no), autenticação por chaves Ed25519, Fail2ban e política padrão UFW deny incoming liberando apenas portas essenciais.',
    descEn:
      'Disable direct root SSH login (PermitRootLogin no), enforce Ed25519 key authentication, Fail2ban, and UFW default deny incoming allowing only essential ports.',
  },
  {
    title: 'Triagem de Incidentes ITIL v4 (N1 / N2)',
    category: 'ITSM / NetOps',
    descPt:
      'Fluxo estruturado: 1) Camada Física/Óptica (link/ONU), 2) Endereçamento IP/DHCP/Gateway, 3) Teste ICMP & Perda de Pacotes (WinMTR), 4) Resolução DNS, 5) Logs de Aplicação.',
    descEn:
      'Structured triage: 1) Physical/Optical layer (link/ONU), 2) IP/DHCP/Gateway addressing, 3) ICMP & Packet Loss trace (WinMTR), 4) DNS resolution, 5) Application logs.',
  },
];

export const TechLabWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';
  const [activeTab, setActiveTab] = useState<LabTab>('subnet');

  // Subnet calculator state
  const [ipInput, setIpInput] = useState('192.168.10.45');
  const [cidrInput, setCidrInput] = useState(24);

  // Topology state
  const [selectedNodeId, setSelectedNodeId] = useState('win-ad');
  const [pingResult, setPingResult] = useState<string | null>(null);

  // NetOps search
  const [netopsSearch, setNetopsSearch] = useState('');

  // Terminal state
  const [termInput, setTermInput] = useState('');
  const [termHistory, setTermHistory] = useState<string[]>([
    'Glauco OS Sandboxed Shell v2.6 — Safe Client-Side Demo',
    isPt
      ? 'Digite "help" para listar os comandos disponíveis.'
      : 'Type "help" to list available simulated commands.',
  ]);

  // Data metrics demo state
  const [actualValues, setActualValues] = useState('1200, 3400, 2850, 5100, 4200');
  const [predValues, setPredValues] = useState('1260, 3290, 2950, 4920, 4310');

  const subnetCalc = useMemo(() => {
    const ipNum = parseIpv4(ipInput);
    if (ipNum === null || cidrInput < 0 || cidrInput > 32) return null;

    const mask = cidrInput === 0 ? 0 : (0xffffffff << (32 - cidrInput)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ipNum & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalAddresses = Math.pow(2, 32 - cidrInput);
    const usableHosts =
      cidrInput === 32 ? 1 : cidrInput === 31 ? 2 : Math.max(0, totalAddresses - 2);
    const firstHost = cidrInput >= 31 ? network : (network + 1) >>> 0;
    const lastHost = cidrInput >= 31 ? broadcast : (broadcast - 1) >>> 0;

    const firstOctet = (ipNum >>> 24) & 255;
    const secondOctet = (ipNum >>> 16) & 255;
    const isPrivate =
      firstOctet === 10 ||
      (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
      (firstOctet === 192 && secondOctet === 168);

    const ipClass =
      firstOctet < 128
        ? 'Class A'
        : firstOctet < 192
          ? 'Class B'
          : firstOctet < 224
            ? 'Class C'
            : 'Class D/E';

    return {
      network: formatIpv4(network),
      broadcast: formatIpv4(broadcast),
      netmask: formatIpv4(mask),
      wildcard: formatIpv4(wildcard),
      firstHost: formatIpv4(firstHost),
      lastHost: formatIpv4(lastHost),
      usableHosts: usableHosts.toLocaleString(),
      binaryIp: toBinaryOctets(ipNum),
      binaryMask: toBinaryOctets(mask),
      isPrivate,
      ipClass,
    };
  }, [ipInput, cidrInput]);

  const metricsCalc = useMemo(() => {
    const actual = actualValues
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((n) => !Number.isNaN(n));
    const pred = predValues
      .split(',')
      .map((v) => Number(v.trim()))
      .filter((n) => !Number.isNaN(n));

    const n = Math.min(actual.length, pred.length);
    if (n < 2) return null;

    let absErr = 0;
    let sqErr = 0;
    let sumY = 0;
    for (let i = 0; i < n; i++) {
      const diff = actual[i] - pred[i];
      absErr += Math.abs(diff);
      sqErr += diff * diff;
      sumY += actual[i];
    }
    const meanY = sumY / n;
    let ssTot = 0;
    for (let i = 0; i < n; i++) {
      ssTot += Math.pow(actual[i] - meanY, 2);
    }

    const mae = absErr / n;
    const rmse = Math.sqrt(sqErr / n);
    const r2 = ssTot === 0 ? 1 : 1 - sqErr / ssTot;

    return {
      samples: n,
      mae: mae.toFixed(2),
      rmse: rmse.toFixed(2),
      r2: r2.toFixed(4),
    };
  }, [actualValues, predValues]);

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = termInput.trim().slice(0, 80);
    if (!raw) return;

    const cmd = raw.toLowerCase();
    const nextLines = [...termHistory, `glauco@workstation:~$ ${raw}`];

    if (cmd === 'clear') {
      setTermHistory([]);
      setTermInput('');
      return;
    } else if (cmd === 'help') {
      nextLines.push(
        'Available commands: help, whoami, neofetch, skills, experience, projects, ping, nslookup, netstat, uname -a, date, clear'
      );
    } else if (cmd === 'whoami') {
      nextLines.push(
        'Glauco Guedes de Lima Sobrinho | Full-Stack Developer & IT Infrastructure Specialist (Catolé do Rocha - PB)'
      );
    } else if (cmd === 'neofetch') {
      nextLines.push(
        'OS: Glauco Workstation OS v2.6 (Y2K Royal Blue Edition)',
        'Role: Full-Stack Dev | NetOps | Windows Server & AD | AWS Cloud',
        'Stack: Python, Java, PHP, JS/TS, React, Next.js, SQL, Docker, Terraform',
        'Location: Catolé do Rocha, Paraíba, Brazil'
      );
    } else if (cmd === 'skills') {
      nextLines.push(
        '[DEV] Python, Java, Spring Boot, PHP, JS/TS, React, Next.js, C#, Ruby, SwiftUI',
        '[INFRA] Windows Server, Active Directory, Linux, LAN, Switches, Routers, GPON, Wi-Fi',
        '[CLOUD] AWS (EC2, S3, EBS, VPC, RDS, DynamoDB, IAM), Docker, Kubernetes, Terraform',
        '[AI/DATA] TensorFlow, Keras, Scikit-learn, Pandas, NumPy, Power BI, SQL, MySQL'
      );
    } else if (cmd === 'experience') {
      nextLines.push(
        '1. Ação Contabilidade & Consultoria — Network Assistant (Oct/2026 - Present)',
        '2. Freelancer — IT Specialist (Jan/2020 - Present)',
        '3. Provedor Alsol + Veloz — Technical Support (Feb/2024 - Sep/2025)',
        '4. Lima e Guedes Construções — Office Assistant (Jan/2020 - Jan/2023)'
      );
    } else if (cmd === 'projects') {
      nextLines.push(
        '- Mini-ITSM — IT Service Desk & Technical Support Portal (ITIL v4 SPA)',
        '- Glauco Guedes | Interactive Professional Portfolio',
        '- Book Recommendation Engine — KNN with Python',
        '- Cat and Dog Image Classifier — CNN with TensorFlow (74% test accuracy)',
        '- Neural Network SMS Text Classifier — Spam Detection with Python',
        '- Health Cost Prediction — Linear Regression (MAE, RMSE, R2)'
      );
    } else if (cmd.startsWith('ping')) {
      nextLines.push(
        'PING 192.168.10.1 (192.168.10.1) 56(84) bytes of data.',
        '64 bytes from 192.168.10.1: icmp_seq=1 ttl=64 time=0.82 ms',
        '64 bytes from 192.168.10.1: icmp_seq=2 ttl=64 time=0.79 ms',
        '--- 192.168.10.1 ping statistics --- 2 packets transmitted, 2 received, 0% packet loss'
      );
    } else if (cmd.startsWith('nslookup')) {
      nextLines.push(
        'Server: 192.168.10.10 (AD-DC01.local)',
        'Name: workstation.glaucoguedes.local | Address: 192.168.10.45'
      );
    } else if (cmd === 'netstat') {
      nextLines.push(
        'Proto  Local Address          State',
        'TCP    0.0.0.0:22 (SSH)       LISTENING (Key-Auth Only)',
        'TCP    0.0.0.0:443 (HTTPS)    LISTENING (TLS 1.3 / CSP)',
        'TCP    192.168.10.10:389      ESTABLISHED (LDAP/AD)'
      );
    } else if (cmd === 'uname -a') {
      nextLines.push('GlaucoOS 2.6.0-workstation #1 SMP x86_64 GNU/Linux (Simulated)');
    } else if (cmd === 'date') {
      nextLines.push(new Date().toString());
    } else {
      nextLines.push(
        `Command not recognized in sandboxed mode: "${raw}". Type "help" for valid commands.`
      );
    }

    setTermHistory(nextLines.slice(-26));
    setTermInput('');
  };

  const selectedNode =
    TOPOLOGY_NODES.find((n) => n.id === selectedNodeId) ?? TOPOLOGY_NODES[0];

  const filteredTopics = NETOPS_TOPICS.filter((item) => {
    const q = netopsSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.descPt.toLowerCase().includes(q) ||
      item.descEn.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="xp-section-banner">
        <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
          {t.techlab.headerTitle}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff' }}>
          {t.techlab.headerSubtitle}
        </p>
      </div>

      {/* Module Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="btn-xp-chrome"
          style={{
            background: activeTab === 'subnet' ? '#dceafe' : undefined,
            borderColor: activeTab === 'subnet' ? '#165cd4' : undefined,
          }}
          onClick={() => setActiveTab('subnet')}
        >
          <Calculator size={14} />
          {t.techlab.tabSubnet}
        </button>

        <button
          type="button"
          className="btn-xp-chrome"
          style={{
            background: activeTab === 'topology' ? '#dceafe' : undefined,
            borderColor: activeTab === 'topology' ? '#165cd4' : undefined,
          }}
          onClick={() => setActiveTab('topology')}
        >
          <Network size={14} />
          {t.techlab.tabTopology}
        </button>

        <button
          type="button"
          className="btn-xp-chrome"
          style={{
            background: activeTab === 'netops' ? '#dceafe' : undefined,
            borderColor: activeTab === 'netops' ? '#165cd4' : undefined,
          }}
          onClick={() => setActiveTab('netops')}
        >
          <BookOpenCheck size={14} />
          {t.techlab.tabNetops}
        </button>

        <button
          type="button"
          className="btn-xp-chrome"
          style={{
            background: activeTab === 'terminal' ? '#dceafe' : undefined,
            borderColor: activeTab === 'terminal' ? '#165cd4' : undefined,
          }}
          onClick={() => setActiveTab('terminal')}
        >
          <Terminal size={14} />
          {t.techlab.tabTerminal}
        </button>

        <button
          type="button"
          className="btn-xp-chrome"
          style={{
            background: activeTab === 'data' ? '#dceafe' : undefined,
            borderColor: activeTab === 'data' ? '#165cd4' : undefined,
          }}
          onClick={() => setActiveTab('data')}
        >
          <BarChart3 size={14} />
          {t.techlab.tabData}
        </button>
      </div>

      {/* TAB 1: IPv4 / CIDR Calculator */}
      {activeTab === 'subnet' && (
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <div>
              <label
                htmlFor="lab-ip-input"
                style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}
              >
                {isPt ? 'Endereço IPv4' : 'IPv4 Address'}
              </label>
              <input
                id="lab-ip-input"
                type="text"
                className="xp-input"
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="192.168.10.45"
              />
            </div>

            <div>
              <label
                htmlFor="lab-cidr-input"
                style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}
              >
                CIDR (/{cidrInput})
              </label>
              <input
                id="lab-cidr-input"
                type="number"
                min={0}
                max={32}
                className="xp-input"
                value={cidrInput}
                onChange={(e) =>
                  setCidrInput(Math.min(32, Math.max(0, Number(e.target.value) || 0)))
                }
              />
            </div>
          </div>

          {subnetCalc ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 10,
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
              }}
            >
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>Network ID:</strong>
                <div>{subnetCalc.network}/{cidrInput}</div>
              </div>
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>Broadcast:</strong>
                <div>{subnetCalc.broadcast}</div>
              </div>
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>Subnet Mask:</strong>
                <div>{subnetCalc.netmask}</div>
              </div>
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>Wildcard Mask:</strong>
                <div>{subnetCalc.wildcard}</div>
              </div>
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>{isPt ? 'Faixa Útil (Hosts):' : 'Usable Host Range:'}</strong>
                <div>{subnetCalc.firstHost} — {subnetCalc.lastHost}</div>
              </div>
              <div style={{ padding: 10, background: '#f1f6fd', borderRadius: 6, border: '1px solid #c5d7ee' }}>
                <strong>{isPt ? 'Total de Hosts Úteis:' : 'Usable Hosts:'}</strong>
                <div>{subnetCalc.usableHosts} ({subnetCalc.ipClass} · {subnetCalc.isPrivate ? 'RFC1918 Private' : 'Public'})</div>
              </div>
              <div style={{ gridColumn: '1 / -1', padding: 10, background: '#07193b', color: '#8ac4ff', borderRadius: 6 }}>
                <div>IP BIN:   {subnetCalc.binaryIp}</div>
                <div>MASK BIN: {subnetCalc.binaryMask}</div>
              </div>
            </div>
          ) : (
            <div style={{ color: '#b82424', fontSize: 13, fontWeight: 600 }}>
              {isPt ? 'Informe um endereço IPv4 válido (ex: 10.0.0.1).' : 'Please enter a valid IPv4 address.'}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Infrastructure Topology Simulator */}
      {activeTab === 'topology' && (
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 13, color: '#334e68' }}>
            {isPt
              ? 'Selecione um nó da topologia corporativa/ISP para inspecionar serviços, endereçamento e diagnóstico:'
              : 'Select a corporate/ISP topology node to inspect services, addressing, and diagnostics:'}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 10,
            }}
          >
            {TOPOLOGY_NODES.map((node) => {
              const active = node.id === selectedNode.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setSelectedNodeId(node.id);
                    setPingResult(null);
                  }}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: active ? '2px solid #165cd4' : '1px solid #b6c8e0',
                    background: active ? '#e3effd' : '#f8fbff',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Server size={15} color="#0d47ab" />
                    <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: '#165cd4', fontWeight: 700 }}>
                      {node.ip}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#0b2554' }}>{node.label}</div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 8,
              background: '#071b40',
              color: '#e6f0ff',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 15, color: '#7cc4ff' }}>{selectedNode.label}</strong>
              <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: '#7ee787' }}>
                ● {selectedNode.status}
              </span>
            </div>
            <div style={{ fontSize: 13 }}>
              {isPt ? selectedNode.rolePt : selectedNode.roleEn}
            </div>
            <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: '#b4d4ff' }}>
              Stack / Tools: {selectedNode.tools}
            </div>

            <div style={{ marginTop: 4 }}>
              <button
                type="button"
                className="btn-xp-chrome"
                style={{ padding: '5px 12px', fontSize: 12 }}
                onClick={() =>
                  setPingResult(
                    `[ICMP ECHO] ${selectedNode.ip} -> 4 packets transmitted, 4 received, 0% loss, avg RTT 1.14ms`
                  )
                }
              >
                <Activity size={14} />
                {isPt ? 'Executar Teste ICMP Simulado' : 'Run Simulated ICMP Test'}
              </button>
            </div>

            {pingResult && (
              <div
                style={{
                  marginTop: 6,
                  padding: '8px 10px',
                  borderRadius: 5,
                  background: '#041026',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: '#7ee787',
                }}
              >
                {pingResult}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NetOps Reference */}
      {activeTab === 'netops' && (
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="search"
            className="xp-input"
            value={netopsSearch}
            onChange={(e) => setNetopsSearch(e.target.value)}
            placeholder={
              isPt
                ? 'Buscar conceito (ex: GPON, Active Directory, SSH, ITIL)...'
                : 'Search concept (e.g. GPON, Active Directory, SSH, ITIL)...'
            }
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredTopics.map((topic) => (
              <div
                key={topic.title}
                style={{
                  padding: 12,
                  borderRadius: 7,
                  border: '1px solid #c6d7ec',
                  background: '#f8fbff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong style={{ color: '#0b2554', fontSize: 14 }}>{topic.title}</strong>
                  <span className="xp-chip" style={{ fontSize: 11 }}>
                    <Shield size={12} />
                    {topic.category}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#243b53' }}>
                  {isPt ? topic.descPt : topic.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Sandboxed Terminal */}
      {activeTab === 'terminal' && (
        <div
          style={{
            borderRadius: 8,
            overflow: 'hidden',
            border: '1px solid #2e4a75',
            background: '#051126',
            color: '#d9ebff',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              background: '#0c2754',
              fontSize: 12,
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>glauco@workstation: ~ (Sandboxed Local Shell)</span>
            <span>Commands: help | neofetch | skills | ping | clear</span>
          </div>

          <div
            style={{
              padding: 14,
              minHeight: 230,
              maxHeight: 300,
              overflowY: 'auto',
              fontSize: 12.5,
              lineHeight: 1.6,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {termHistory.map((line, i) => (
              <div key={i} style={{ whiteSpace: 'pre-wrap' }}>
                {line}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleTerminalSubmit}
            style={{
              display: 'flex',
              borderTop: '1px solid #1b3a6e',
              padding: '8px 12px',
              gap: 8,
              background: '#071733',
            }}
          >
            <span style={{ color: '#5cb3ff', fontSize: 13, alignSelf: 'center' }}>$</span>
            <input
              type="text"
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              placeholder="help"
              aria-label="Terminal command input"
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: 13,
                outline: 'none',
              }}
            />
            <button type="submit" className="btn-xp-chrome" style={{ padding: '4px 12px', fontSize: 12 }}>
              Run
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: Data & Regression Metrics Demo */}
      {activeTab === 'data' && (
        <div className="xp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, color: '#243b53' }}>
            {isPt
              ? 'Demonstração interativa das métricas de avaliação utilizadas no projeto Health Cost Prediction (MAE, RMSE e R²):'
              : 'Interactive demonstration of evaluation metrics used in the Health Cost Prediction project (MAE, RMSE, and R²):'}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            <div>
              <label htmlFor="actual-vals" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                {isPt ? 'Valores Reais (separados por vírgula)' : 'Actual Values (comma-separated)'}
              </label>
              <input
                id="actual-vals"
                type="text"
                className="xp-input"
                value={actualValues}
                onChange={(e) => setActualValues(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="pred-vals" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                {isPt ? 'Valores Preditos (separados por vírgula)' : 'Predicted Values (comma-separated)'}
              </label>
              <input
                id="pred-vals"
                type="text"
                className="xp-input"
                value={predValues}
                onChange={(e) => setPredValues(e.target.value)}
              />
            </div>
          </div>

          {metricsCalc && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 10,
                fontFamily: 'var(--font-mono)',
              }}
            >
              <div style={{ padding: 12, background: '#eef5fd', borderRadius: 6, border: '1px solid #b8d0ee' }}>
                <div style={{ fontSize: 11, color: '#486581' }}>SAMPLES (N)</div>
                <strong style={{ fontSize: 18, color: '#0a3d91' }}>{metricsCalc.samples}</strong>
              </div>
              <div style={{ padding: 12, background: '#eef5fd', borderRadius: 6, border: '1px solid #b8d0ee' }}>
                <div style={{ fontSize: 11, color: '#486581' }}>MAE</div>
                <strong style={{ fontSize: 18, color: '#0a3d91' }}>{metricsCalc.mae}</strong>
              </div>
              <div style={{ padding: 12, background: '#eef5fd', borderRadius: 6, border: '1px solid #b8d0ee' }}>
                <div style={{ fontSize: 11, color: '#486581' }}>RMSE</div>
                <strong style={{ fontSize: 18, color: '#0a3d91' }}>{metricsCalc.rmse}</strong>
              </div>
              <div style={{ padding: 12, background: '#eef5fd', borderRadius: 6, border: '1px solid #b8d0ee' }}>
                <div style={{ fontSize: 11, color: '#486581' }}>R² SCORE</div>
                <strong style={{ fontSize: 18, color: '#0a3d91' }}>{metricsCalc.r2}</strong>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#486581' }}>
            <CheckCircle2 size={14} color="#165cd4" />
            <span>
              {isPt
                ? 'Cálculo executado 100% localmente no navegador em TypeScript.'
                : 'Computed 100% locally in the browser using TypeScript.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
