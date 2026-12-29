# msehomekit Application — Parent App

## Capabilities

```mermaid
flowchart LR
    PARENT["Parent"]
    LOGIN["Login"]
    CHILD["Add child"]
    INVITE["Invite therapist"]
    TREAT["View treatments"]

    PARENT --> LOGIN
    PARENT --> CHILD
    PARENT --> INVITE
    PARENT --> TREAT

    classDef bw fill:#fff,stroke:#000,color:#000
    class PARENT,LOGIN,CHILD,INVITE,TREAT bw
    linkStyle default stroke:#000
```

| Capability | Description |
|---|---|
| **Login** | The parent signs in to the app. |
| **Add child** | The parent adds a child profile. |
| **Invite therapist** | The parent invites a therapist to work with a child. |
| **View treatments** | The parent views the child's treatments. |
