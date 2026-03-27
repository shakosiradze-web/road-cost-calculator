import { useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { TableCard } from '../components/ui/TableCard';
import { useAppState } from '../context/AppStateContext';

export function BackupPage() {
  const { exportFullState, importFullState } = useAppState();
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');

  const download = () => {
    const data = exportFullState();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `betoni-erpi-rezervi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('ფაილი ჩამოტვირთულია.');
  };

  const onPickFile = () => fileRef.current?.click();

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!window.confirm('მიმდინარე მონაცემები ჩანაცვლდება. გაგრძელება?')) return;
        importFullState(data);
        setMsg('მონაცემები აღდგა.');
      } catch {
        setMsg('ფაილი ვერ წაიკითხა.');
      }
      e.target.value = '';
    };
    reader.readAsText(f);
  };

  return (
    <div className="page-stack">
      <TableCard title="რეზერვი და აღდგენა">
        <p className="muted">
          ყველა ჩანაწერი (საწყობი, წარმოება, გაყიდვები, დებიტორები, სალარო) ინახება ბრაუზერის localStorage-ში. JSON ფაილის დანამატებით შეგიძლიათ სრული ასლი გადმოიტანოთ ან აღადგინოთ.
        </p>
        <div className="backup-actions">
          <Button type="button" onClick={download}>
            რეზერვის ჩამოტვირთვა (JSON)
          </Button>
          <Button type="button" variant="secondary" onClick={onPickFile}>
            აღდგენა ფაილიდან
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden-file" onChange={onFile} />
        </div>
        {msg ? <p className="hint-ok">{msg}</p> : null}
      </TableCard>
    </div>
  );
}
