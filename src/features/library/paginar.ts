type Pagina<T> = { data:T[] | null; error:unknown; count:number | null }

export async function paginar<T>(buscar: (de:number, ate:number) => PromiseLike<Pagina<T>>) {
  const itens: T[] = []
  while (true) {
    const {data,error,count} = await buscar(itens.length, itens.length + 499)
    if (error || !data) throw error
    itens.push(...data)
    if (!data.length || (count !== null && itens.length >= count)) return itens
  }
}
