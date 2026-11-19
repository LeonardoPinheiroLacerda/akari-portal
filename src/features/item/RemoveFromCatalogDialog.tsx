import { useId, useState } from 'react'
import { toast } from 'sonner'
import { useRemoveFromCatalog } from '@/api/generated/endpoints/anime/anime'
import { toastError } from '@/api/errors'
import { invalidate } from '@/api/query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Icon } from '@/components/ui/icon'
import { Input } from '@/components/ui/input'

const LOSES = [
  'A pasta, as subpastas e os arquivos cadastrados no catálogo',
  'Pareamento com episódios do TMDB e histórico de visualização',
  'O anime vinculado: dados da AniList, vínculo TMDB, overrides e franquia',
  'O anime nas listas dos perfis',
  'Histórico de downloads de torrent e downloads em andamento',
  'Cópias no cache de vídeo e reproduções abertas',
]
const KEEPS = [
  'Os arquivos de vídeo no provedor',
  'O rastreio de torrent (o próximo episódio cadastra a pasta de novo)',
  'Notificações antigas',
]

/**
 * Confirma e remove o item do catálogo: o akari esquece a pasta, as subpastas e o anime vinculado,
 * sem apagar os arquivos do provedor. Mesmo formato da confirmação de desvincular: o que sai, o que
 * fica e o nome da pasta digitado. Usado pela página do item e pela lista do Catálogo.
 */
export function RemoveFromCatalogDialog({
  folderId,
  folderName,
  folderPath,
  onClose,
  onRemoved,
}: {
  folderId: number
  folderName: string
  folderPath: string
  onClose: () => void
  /** Chamado antes de invalidar, para a página do item sair antes de as consultas dela serem refeitas. */
  onRemoved?: () => void
}) {
  const [text, setText] = useState('')
  const inputId = useId()
  const remove = useRemoveFromCatalog()
  const ok = text.trim().toLowerCase() === folderName.toLowerCase()

  const confirm = () =>
    remove.mutate(
      { folderId },
      {
        onSuccess: () => {
          onClose()
          onRemoved?.()
          toast.success(`${folderName} removido do catálogo`)
          void Promise.all([invalidate.catalog(), invalidate.anime(), invalidate.torrents(), invalidate.cache()])
        },
        onError: (e) => toastError(e, 'Não foi possível remover o item'),
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <DialogContent
        title={`Remover ${folderName} do catálogo?`}
        description={
          <>
            O akari esquece <b className="font-mono font-medium text-text">{folderPath}</b>; os arquivos no provedor não são
            apagados.
          </>
        }
        width={640}
      >
        <div className="grid gap-4 px-5 py-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))]">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-danger">Será removido</span>
            {LOSES.map((t) => (
              <span key={t} className="flex gap-2 text-13 leading-[1.4]">
                <Icon name="remove" size={16} className="text-danger" />
                {t}
              </span>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-[var(--ok-fg)]">Continua como está</span>
            {KEEPS.map((t) => (
              <span key={t} className="flex gap-2 text-13 leading-[1.4]">
                <Icon name="check" size={16} className="text-[var(--ok-fg)]" />
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-t border-line bg-code px-5 py-3">
          <label htmlFor={inputId} className="basis-full text-sm text-muted">
            Para confirmar, digite <b className="font-mono text-text">{folderName}</b>
          </label>
          <Input
            id={inputId}
            mono
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-w-[240px] flex-1"
            autoFocus
          />
          <Button disabled={remove.isPending} onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger-solid" disabled={!ok} loading={remove.isPending} onClick={confirm}>
            Remover do catálogo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
