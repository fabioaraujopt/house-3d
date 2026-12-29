// Download the binary model in parallel, preserving every original GLB byte.
export async function loadHouse(loader, onProgress) {
  const parts = [
  {
    "url": "./model-ee4f9327c8eedb.bin",
    "size": 37748736,
    "offset": 0
  },
  {
    "url": "./model-2326462b180001.bin",
    "size": 37748736,
    "offset": 37748736
  },
  {
    "url": "./model-01734b35357fac.bin",
    "size": 34156472,
    "offset": 75497472
  }
];
  const total = parts.reduce((sum, p) => sum + p.size, 0);
  const bytes = new Uint8Array(total);
  let loaded = 0;
  const controller = new AbortController();
  async function loadPart({url, size, offset}) {
    const response = await fetch(new URL(url, import.meta.url), {signal: controller.signal});
    if (!response.ok) throw new Error('Model download failed (' + response.status + ')');
    let count = 0;
    function put(chunk) {
      if (count + chunk.byteLength > size) throw new Error('Unexpected model part size');
      bytes.set(chunk, offset + count);
      count += chunk.byteLength;
      loaded += chunk.byteLength;
      onProgress({loaded, total});
    }
    if (response.body) {
      const reader = response.body.getReader();
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        put(value);
      }
    } else {
      put(new Uint8Array(await response.arrayBuffer()));
    }
    if (count !== size) throw new Error('Model download incomplete');
  }
  try {
    await Promise.all(parts.map(loadPart));
    document.getElementById('status').textContent = 'Preparing 3D view…';
    return await loader.parseAsync(bytes.buffer, '');
  } catch (error) {
    controller.abort();
    throw error;
  }
}
