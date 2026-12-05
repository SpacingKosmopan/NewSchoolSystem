# Schemat bazy danych — system szkolny

Proponowany model relacyjny dla danych wejściowych. Dialekt SQL: **PostgreSQL**.

```mermaid
classDiagram
    namespace SchoolData {
        class school {
            number id
            string name
            Array~string~ schoolYears
            livingAddress address
        }
        class livingAddress {
            string city
            string street
        }
        class teacher {
            number id
            string firstName
            string lastName
            string title
            string email
            Array~number~ schoolId
            Array~subjects~ subjects
        }
        class classe {
            number id
            number schoolId
            string name
            string profile
            string schoolYear
            number tutorId
            Array~classSubject~ subjects
        }
        class classSubject {
            subjects subject
            number teacherId
        }
        class student {
            number id
            string firstName
            string lastName
            number classId
            string birthDate
            contactData contact
        }
        class contactData {
            string email
            string parentPhone
        }
    }
    %% dane kontaktowe zagnieżdżone w uczniu
    student "1" *-- "1" contactData : uczeń ma dane kontaktowe
    %% adres jest zagnieżdżony w szkole
    school "1" *-- "1" livingAddress : szkoła posiada adres
    teacher "0..*" --> "0..*" school : nauczyciel uczy w szkole
    teacher "*" --> "*" subjects : nauczyciel naucza przedmioty
    classe "*" --> "1" teacher : klasa ma wychowawcę
    classe "0..*" --> "1" school : klasa należy do szkoły
    %% classSubject jest zagnieżdżony w klasie
    classSubject "*" --* "1" classe : klasa ma przedmioty
    classSubject "*" --> "1" subjects : dany przedmiot
    classSubject "*" --> "1" teacher : przedmiot jest nauczany przez nauczyciela
    student "*" --> "1" classe : uczeń należy do klasy

    namespace Grades {
        class assessment {
            number id
            number classId
            string title
            gradeTypes type
            subjects subject
            number weight
            string description
            string createdAt
        }
        class assignment {
            number id
            number classId
            string title
            subjects subject
            gradeTypes type
            string short
            number weight
            string color
            number semester
        }
        class grade {
            number id
            number studentId
            number assignmentId
            number value
            string comment
            string createdAt
            Array~improvement~ improvements
        }
        class improvement {
            number value
            string createdAt
            string comment
            number weight
        }
    }
    assessment "*" --> "1" classe : wydarzenie w terminarzu klasy
    assessment "*" --> "1" gradeTypes : typ wydarzenia w terminarzu
    assessment "*" --> "1" subjects : wydarzenie w terminarzu z przedmiotu
    assignment "*" --> "1" classe : temat oceny z klasy
    assignment "*" --> "1" subjects : temat oceny z przedmiotu
    assignment "*" --> "1" gradeTypes : temat oceny jest typu
    grade "*" --> "1" student : ocenę dostał uczeń
    grade "*" --> "1" assignment : ocena jest z tematu
    %% poprawa zagnieżdżona w ocenie
    grade "1" *-- "0..*" improvement : ocena może mieć poprawy

    namespace Attendance {
        class attendance {
            number id
            number lessonId
            Array~attendanceStatus~ statuses
        }
        class attendanceStatus {
            number studentId
            attendanceStatuses status
        }
        class lesson {
            number id
            number classId
            number teacherId
            subjects subject
            string date
            string startTime
            string endTime
            string topic
            string createdAt
            number attendanceId
        }
    }
    attendance "1" <--> "1" lesson : lekcja ma listę obecności
    attendance "1" *-- "*" attendanceStatus : lista statusów obeczności uczniów
    attendanceStatus "*" --> "1" student : wpis obecności ucznia
    attendanceStatus "0..*" --> "1" attendanceStatuses : status obecności ucznia
    lesson "*" --> "1" classe : lekcja przeprowadzona w klasie
    lesson "*" --> "1" teacher : lekcję przeprowadził nauczyciel
    lesson "*" --> "1" subjects : lekcja danego przedmiotu

    namespace Enumerations {
        class subjects {
            <<enumeration>>
            MATH = "Matematyka"
            POLISH = "Język polski"
            ENGLISH = "Język angielski"
            BIOLOGY = "Biologia"
            ASTRONOMY = "Astronomia"
        }
        class gradeTypes {
            <<enumeration>>
            ACTIVITY = "Aktywność"
            OTHER = "Inna"
            QUIZ = "Kartkówka"
            ORAL = "Odpowiedź ustna"
            TEST = "Sprawdzian"
            HOMEWORK = "Zadanie"
            NOTEBOOK = "Zeszyt"
            ANNUAL_PREDICTED = "Przewidywana roczna"
            SEMESTER_PREDICTED = "Przewidywana śródroczna"
            ANNUAL = "Roczna"
            SEMESTER = "Śródroczna"
        }
        class attendanceStatuses {
            <<enumeration>>
            PRESENT = "ob"
            ABSENT = "nb"
            EXCUSED = "zw"
            EARLY = "zk"
            LATE = "sp"
        }
    }
```
