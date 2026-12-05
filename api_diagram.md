# REST API - diagram

## Dane szkoły

```mermaid
flowchart TB
    API(["REST API"])

    API --> SCHOOLS["Schools"]
    SCHOOLS --> S1["GET /api/schools"]
    S1 --> S1D["Zwraca listę szkół"]

    SCHOOLS --> S2["GET /api/schools/:id"]
    S2 --> S2D["Zwraca szkołę wg ID"]
    S2D --> S2E["404"]

    SCHOOLS --> S3["GET /api/schools/:id/classes"]
    S3 --> S3D["Zwraca klasy danej szkoły"]
    S3D --> S3E["404"]

    API --> SUBJECTS["Subjects & Grade Types"]
    SUBJECTS --> Su1["GET /api/subjects"]
    Su1 --> Su1D["Zwraca listę przedmiotów"]

    SUBJECTS --> Su2["GET /api/grade-types"]
    Su2 --> Su2D["Zwraca typy ocen (kategorie)"]

    API --> TEACHERS["Teachers"]
    TEACHERS --> T1["GET /api/teachers"]
    T1 --> T1D["Zwraca listę nauczycieli"]

    TEACHERS --> T2["GET /api/teachers/:id"]
    T2 --> T2D["Zwraca nauczyciela wg ID"]
    T2D --> T2E["404"]

    TEACHERS --> T3["GET /api/teachers/:id/classes"]
    T3 --> T3D["Zwraca klasy, w których nauczyciel jest wychowawcą"]
    T3D --> T3E["404"]

    API --> CLASSES["Classes"]
    CLASSES --> C1["GET /api/classes/:id"]
    C1 --> C1D["Zwraca klasę wg ID"]
    C1D --> C1E["404"]

    CLASSES --> C2["GET /api/classes/:id/students"]
    C2 --> C2D["Zwraca uczniów danej klasy"]
    C2D --> C2E["404"]

    API --> STUDENTS["Students"]
    STUDENTS --> St1["GET /api/students/:id"]
    St1 --> St1D["Zwraca ucznia wg ID"]
    St1D --> St1E["404"]

    STUDENTS --> St2["GET /api/students/:id/grades"]
    St2 --> St2D["Zwraca oceny ucznia"]
    St2D --> St2E["404"]

    classDef get fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef description fill:#fefefe,stroke:#444,color:#444
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

    class S1,S2,S3,Su1,Su2,T1,T2,T3,C1,C2,St1,St2 get
    class S1D,S2D,S3D,Su1D,Su2D,T1D,T2D,T3D,C1D,C2D,St1D,St2D description
    class S2E,S3E,T2E,T3E,C1E,C2E,St1E,St2E error
```

## Klasy, lekcje

```mermaid
flowchart TB
    API(["REST API"])

    API --> CLASSES["Classes"]
    CLASSES --> C1["GET /api/classes/:id/lessons"]
    C1 --> C1D["Zwraca lekcje danej klasy"]
    C1D --> C1E["404"]

    CLASSES --> C2["POST /api/classes/:id/lessons"]
    C2 --> C2D["Tworzy nową lekcję"]
    C2D --> C2E["400 / 404"]

    CLASSES --> C3["GET /api/classes/:id/assessments"]
    C3 --> C3D["Zwraca zaplanowane sprawdziany i inne formy oceniania"]
    C3D --> C3E["404"]

    CLASSES --> C4["POST /api/classes/:id/assessments"]
    C4 --> C4D["Tworzy formę oceniania"]
    C4D --> C4E["400 / 404"]

    CLASSES --> C5["GET /api/classes/:id/assignments"]
    C5 --> C5D["Zwraca zadania i prace danej klasy"]
    C5D --> C5E["404"]

    CLASSES --> C6["POST /api/classes/:id/assignments"]
    C6 --> C6D["Tworzy nowe zadanie lub pracę"]
    C6D --> C6E["400 / 404 / 409"]

    API --> LESSONS["Lessons"]
    LESSONS --> L1["GET /api/lessons/:id"]
    L1 --> L1D["Zwraca lekcję wg ID"]
    L1D --> L1E["404"]

    LESSONS --> L2["PUT /api/lessons/:id"]
    L2 --> L2D["Aktualizuje dane lekcji"]
    L2D --> L2E["400 / 404"]

    classDef get fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef post fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef put fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef description fill:#fefefe,stroke:#444,color:#444
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

    class C1,C3,C5,L1 get
    class C2,C4,C6 post
    class L2 put
    class C1D,C2D,C3D,C4D,C5D,C6D,L1D,L2D description
    class C1E,C2E,C3E,C4E,C5E,C6E,L1E,L2E error
```

## Oceny, obecność

```mermaid
flowchart TB
    API(["REST API"])

    API --> ASSIGNMENTS["Assignments"]
    ASSIGNMENTS --> A1["GET /api/assignments/:id/grades"]
    A1 --> A1D["Zwraca oceny przypisane do zadania"]
    A1D --> A1E["404"]

    ASSIGNMENTS --> A2["POST /api/assignments/:id/grades"]
    A2 --> A2D["Dodaje oceny wielu uczniom jednocześnie"]
    A2D --> A2E["400 / 404"]

    API --> GRADES["Grades"]
    GRADES --> G1["PUT /api/grades/:id"]
    G1 --> G1D["Aktualizuje wartość i komentarz oceny"]
    G1D --> G1E["400 / 404"]

    GRADES --> G2["DELETE /api/grades/:id"]
    G2 --> G2D["Usuwa ocenę ucznia"]
    G2D --> G2E["404"]

    API --> ATTENDANCE["Attendance"]
    ATTENDANCE --> At1["GET /api/lessons/:id/attendance"]
    At1 --> At1D["Zwraca frekwencję z danej lekcji"]
    At1D --> At1E["404"]

    ATTENDANCE --> At2["PUT /api/lessons/:id/attendance"]
    At2 --> At2D["Zapisuje lub aktualizuje frekwencję"]
    At2D --> At2E["400 / 404"]

    classDef get fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef post fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef put fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef delete fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef description fill:#fefefe,stroke:#444,color:#444
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

    class A1,At1 get
    class A2 post
    class G1,At2 put
    class G2 delete
    class A1D,A2D,G1D,G2D,At1D,At2D description
    class A1E,A2E,G1E,G2E,At1E,At2E error
```

## Specjalny endpoint - wszystkie informacje o przedmiocie w klasie

```mermaid
flowchart TB
    API(["REST API"])
    API --> CLASSES["Classes"]

    CLASSES --> FULL["GET /api/schools/:schoolId/classes/:classId/subjects/:subject/full"]

    FULL --> DESC["Zwraca kompletny kontekst klasy dla wybranego przedmiotu"]

    DESC --> SCHOOL["School"]
    DESC --> CLASS["Class + Tutor"]
    DESC --> SUBJECT["Subject + Teacher"]
    DESC --> TEACHERS["Teachers"]
    DESC --> STUDENTS["Students + Grades"]
    DESC --> LESSONS["Lessons + Attendance"]
    DESC --> ASSESSMENTS["Assessments"]
    DESC --> ASSIGNMENTS["Assignments"]
    DESC --> DICTIONARIES["Dictionaries"]

    FULL --> ERR["400 / 404"]

    classDef get fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef description fill:#fefefe,stroke:#444,color:#444
    classDef data fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef error fill:#fee2e2,stroke:#dc2626,color:#7f1d1d

    class FULL get
    class DESC description
    class SCHOOL,CLASS,SUBJECT,TEACHERS,STUDENTS,LESSONS,ASSESSMENTS,ASSIGNMENTS,DICTIONARIES data
    class ERR error
```
