# Categorical colors: `core-ui/category`

Gives each entity of one kind (the agents of a conversation, the teams of a project) a color with no meaning attached. For a status, use `core-ui/ToneBadge` instead.

```tsx
import { categoryClasses } from 'core-ui/category';
import { Avatar, AvatarFallback } from 'core-ui/primitives/avatar';

type Agent = { id: string; name: string };

export function AgentList({ agents }: { agents: Agent[] }) {
    return (
        <ul>
            {agents.map((agent, index) => {
                const color = categoryClasses(index);
                return (
                    <li key={agent.id} className="flex items-center gap-2">
                        <Avatar>
                            <AvatarFallback className={color.surface}>{agent.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <span className={color.text}>{agent.name}</span>
                    </li>
                );
            })}
        </ul>
    );
}
```

- `text` colors a name on the page; `surface` gives a soft background with its text, for an avatar or a badge.
- The color follows the index: take it from a stable order, not from a list the user sorts or filters, or an entity changes color.
- There are `CATEGORY_COUNT` colors (6), then they repeat. The name or initials must always say which entity it is.
