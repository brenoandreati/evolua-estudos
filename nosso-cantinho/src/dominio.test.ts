import { describe, expect, it } from 'vitest';
import type { Tarefa } from '../shared/model';
import { validarDados } from '../shared/model';
import { conquistas, contar, dataLocal, estaAtrasada, filtrar, inicioDaSemana, ordenar, textoVencimento } from './dominio';

let n = 0;
function tarefa(p: Partial<Tarefa> = {}): Tarefa {
  n++;
  return {
    id: `t${n}`,
    titulo: `Tarefa ${n}`,
    descricao: '',
    responsavel: 'Roberto',
    vencimento: null,
    prioridade: 'media',
    status: 'pendente',
    criadaPor: 'Tamires',
    criadaEm: `2026-12-01T12:00:0${n % 10}Z`,
    alteradaEm: '2026-12-01T12:00:00Z',
    alteradaPor: 'Tamires',
    concluidaEm: null,
    concluidaPor: null,
    ...p,
  };
}

const HOJE = '2026-12-04'; // sexta-feira

describe('datas', () => {
  it('usa o horário de Brasília', () => {
    // 02:00 UTC do dia 5 ainda é dia 4 em Brasília (UTC-3)
    expect(dataLocal(new Date('2026-12-05T02:00:00Z'))).toBe('2026-12-04');
  });
  it('a semana começa na segunda', () => {
    expect(inicioDaSemana('2026-12-04')).toBe('2026-11-30');
    expect(inicioDaSemana('2026-11-30')).toBe('2026-11-30');
    expect(inicioDaSemana('2026-12-06')).toBe('2026-11-30'); // domingo
  });
  it('descreve o vencimento', () => {
    expect(textoVencimento('2026-12-04', HOJE)).toBe('Vence hoje');
    expect(textoVencimento('2026-12-05', HOJE)).toBe('Vence amanhã');
    expect(textoVencimento('2026-12-11', HOJE)).toBe('Vence sex, 11 dez');
    expect(textoVencimento('2026-12-03', HOJE)).toBe('Atrasada desde ontem');
    expect(textoVencimento('2026-12-01', HOJE)).toBe('Atrasada há 3 dias');
  });
});

describe('contagens', () => {
  it('conta por status e atrasadas', () => {
    const lista = [
      tarefa({ vencimento: '2026-12-01' }),
      tarefa({ status: 'andamento' }),
      tarefa({ status: 'concluida', vencimento: '2026-12-01', concluidaEm: '2026-12-02T10:00:00Z' }),
    ];
    expect(contar(lista, HOJE)).toEqual({ total: 3, pendentes: 1, andamento: 1, concluidas: 1, atrasadas: 1 });
    expect(estaAtrasada(lista[2], HOJE)).toBe(false);
  });

  it('conquistas contam só a semana atual, por responsável', () => {
    const lista = [
      tarefa({ status: 'concluida', responsavel: 'Roberto', concluidaEm: '2026-12-01T10:00:00Z' }),
      tarefa({ status: 'concluida', responsavel: 'Tamires', concluidaEm: '2026-12-04T10:00:00Z' }),
      tarefa({ status: 'concluida', responsavel: 'Tamires', concluidaEm: '2026-12-03T10:00:00Z' }),
      tarefa({ status: 'concluida', responsavel: 'Roberto', concluidaEm: '2026-11-29T10:00:00Z' }), // semana passada
      tarefa(),
    ];
    expect(conquistas(lista, HOJE)).toEqual({ semana: 3, porPessoa: { Roberto: 1, Tamires: 2 }, desdeSempre: 4 });
  });
});

describe('ordem e filtros', () => {
  it('atrasadas primeiro, depois por vencimento; concluídas no fim', () => {
    const concluida = tarefa({ status: 'concluida', concluidaEm: '2026-12-04T10:00:00Z' });
    const semData = tarefa({ prioridade: 'alta' });
    const amanha = tarefa({ vencimento: '2026-12-05' });
    const atrasada = tarefa({ vencimento: '2026-12-02' });
    expect(ordenar([concluida, semData, amanha, atrasada], HOJE).map((t) => t.id)).toEqual([
      atrasada.id,
      amanha.id,
      semData.id,
      concluida.id,
    ]);
  });

  it('filtra por status e responsável', () => {
    const a = tarefa({ responsavel: 'Tamires', status: 'andamento' });
    const b = tarefa({ responsavel: 'Roberto', vencimento: '2026-12-01' });
    expect(filtrar([a, b], 'andamento', 'todos', HOJE)).toEqual([a]);
    expect(filtrar([a, b], 'todas', 'Roberto', HOJE)).toEqual([b]);
    expect(filtrar([a, b], 'atrasadas', 'todos', HOJE)).toEqual([b]);
  });
});

describe('validação', () => {
  it('exige nome e responsável válido', () => {
    expect(validarDados({ titulo: ' ', responsavel: 'Roberto', prioridade: 'baixa' }).ok).toBe(false);
    expect(validarDados({ titulo: 'Lavar louça', responsavel: 'Ana', prioridade: 'baixa' }).ok).toBe(false);
    const r = validarDados({ titulo: ' Lavar louça ', responsavel: 'Tamires', prioridade: 'alta', vencimento: '' });
    expect(r).toEqual({ ok: true, valor: { titulo: 'Lavar louça', descricao: '', responsavel: 'Tamires', vencimento: null, prioridade: 'alta' } });
  });
  it('recusa datas impossíveis', () => {
    expect(validarDados({ vencimento: '2026-02-30' }, true).ok).toBe(false);
  });
});
