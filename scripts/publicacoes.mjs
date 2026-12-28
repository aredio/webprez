// Integração contra PostgREST local com o professor de teste já cadastrado.
import assert from 'node:assert/strict'

const base = 'http://127.0.0.1:35439/'
const jwt = process.env.JWT_TESTE
assert.ok(jwt, 'Informe JWT_TESTE do professor local.')
async function api(path, method = 'GET', body, professor = false, negado = false) {
  const headers = {'Content-Type':'application/json', Prefer:'return=representation'}
  if (professor) headers.Authorization = 'Bearer ' + jwt
  const r = await fetch(base + path, {method, headers, body:JSON.stringify(body)})
  if (negado) return assert.ok([400,401,403,404].includes(r.status), path + ' HTTP ' + r.status)
  assert.ok(r.ok, path + ' HTTP ' + r.status)
  const texto = await r.text()
  return texto && JSON.parse(texto)
}
const [materia] = await api('subjects','POST',{ordem:99999,nome:'Teste de publicação',cor:'#123456'},true)
try {
  // Fixture local em storage.objects no bucket aulas, com owner_id do professor.
  const arquivo = materia.owner_id + '/' + materia.owner_id + '.png'
  const markdown = '# Primeira\n---\n![Foto](https://projeto.test/storage/v1/object/authenticated/aulas/' + arquivo + ')\n<!-- /storage/v1/object/authenticated/aulas/' + arquivo.replace('.png','.jpg') + ' -->'
  const [aula] = await api('lessons','POST',{subject_id:materia.id,numero:1,titulo:'Aula',markdown},true)
  const gerir = (p_acao,p_token,p_versao) => api('rpc/gerir_publicacao','POST',{p_aula:aula.id,p_acao,p_token,p_versao,p_midias:p_versao===aula.atualizado_em?[arquivo]:[]},true)
  const ler = (p_token,p_arquivo) => api('rpc/ler_publicacao','POST',{p_token,p_arquivo})
  assert.equal((await gerir('consultar')).token,null)
  assert.equal(await ler(aula.id),null)
  await api('rpc/gerir_publicacao','POST',{p_aula:aula.id,p_acao:'publicar',p_versao:aula.atualizado_em,
    p_midias:[arquivo.replace('.png','.webp')]},true,true)
  const {token} = await gerir('publicar',null,aula.atualizado_em)
  assert.match(token,/^[0-9a-f]{64}$/)
  for (const path of ['lessons','subjects','publicacoes','publicacoes?select=token','privado.publicacoes','rpc/ler_publicacao']) {
    await api(path,'GET',undefined,false,true)
  }
  await api('rpc/gerir_publicacao','POST',{p_aula:aula.id,p_acao:'consultar'},false,true)
  for (const valor of [null,'','%',token.slice(0,16),'f'.repeat(64)]) assert.equal(await ler(valor),null)
  assert.deepEqual(await ler(token),{titulo:'Aula',markdown})
  assert.deepEqual(await ler(token,arquivo),{arquivo})
  assert.equal(await ler(token,arquivo.replace('.png','.jpg')),null)
  const [nova] = await api('lessons?id=eq.'+aula.id,'PATCH',{markdown:'# Revisada'},true)
  assert.equal((await ler(token)).markdown,markdown)
  await assert.rejects(gerir('atualizar',token,aula.atualizado_em))
  assert.equal((await gerir('atualizar',token,nova.atualizado_em)).token,token)
  assert.equal((await ler(token)).markdown,nova.markdown)
  assert.equal(await ler(token,arquivo),null)
  await gerir('despublicar',token)
  assert.equal(await ler(token),null)
  const criadas = await Promise.all(Array.from({length:6}, () => api("lessons","POST",{subject_id:materia.id,titulo:"Nova",markdown:""},true)))
  assert.deepEqual(criadas.map(([a]) => a.numero).sort(),[2,3,4,5,6,7])
  const republicada = await gerir('publicar',null,nova.atualizado_em)
  assert.notEqual(republicada.token,token)
  assert.equal(await ler(token),null)
  await api('lessons?id=eq.'+aula.id,'DELETE',undefined,true)
  assert.equal(await ler(republicada.token),null)
  console.log('Privacidade, isolamento do rascunho, mídia, atualização, revogação e exclusão passaram.')
} finally {
  await api('subjects?id=eq.'+materia.id,'DELETE',undefined,true)
}
