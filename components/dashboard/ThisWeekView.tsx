import BoardMatrix from '@/components/dashboard/BoardMatrix'
import CallsTable from '@/components/dashboard/CallsTable'
import type { FlaggedLines } from '@/lib/types'

export default function ThisWeekView({ feed }: { feed: FlaggedLines }) {
  const { account } = feed

  return (
    <div className="space-y-6 mk:space-y-8">
      <BoardMatrix boards={feed.boards} />
      <CallsTable
        items={feed.items}
        total={feed.total}
        pending={account.mix.pending}
        noMatch={account.mix.noMatch}
      />
    </div>
  )
}
