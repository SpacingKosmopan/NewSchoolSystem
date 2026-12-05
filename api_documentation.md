# Dokumentacja REST API

## **1. Szkoły, słowniki i nauczyciele**

| Metoda i endpoint               | Co przyjmuje                           | Co zwraca                                                                                                  |
| ------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `GET /api/schools`              | Nic                                    | `200`: `{ result: School[] }` - tablica szkół                                                              |
| `GET /api/schools/:id`          | `Path: id` - ID szkoły (`number`)      | `200`: `{ result: School }`; `404`: szkoła nie istnieje                                                    |
| `GET /api/schools/:id/classes`  | `Path: id` - ID szkoły (`number`)      | `200`: `{ result: Class[] }`; `404`: szkoła nie istnieje                                                   |
| `GET /api/subjects`             | Nic                                    | `200`: `{ result: SubjectsDictionary }` - obiekt kodów przedmiotów                                         |
| `GET /api/grade-types`          | Nic                                    | `200`: `{ result: GradeTypesDictionary }` - obiekt typów ocen                                              |
| `GET /api/teachers`             | Nic                                    | `200`: `{ result: Teacher[] }` - tablica nauczycieli                                                       |
| `GET /api/teachers/:id`         | `Path: id` - ID nauczyciela (`number`) | `200`: `{ result: Teacher }`; `404`: nauczyciel nie istnieje                                               |
| `GET /api/teachers/:id/classes` | `Path: id` - ID nauczyciela (`number`) | `200`: `{ result: Class[] }` - klasy, w których nauczyciel jest wychowawcą; `404`: nauczyciel nie istnieje |

### **Przykładowe typy zwracanych obiektów**

#### **School**

```javascript
{
  "id": 0,
  "name": "Technikum Informatyczno-Astronomiczne",
  "address": {
    "city": "Kraków",
    "street": "ul. Mikołaja Kopernika 68r"
  },
  "schoolYears": ["2026/2027"]
}
```

#### **Teacher**

```javascript
{
  "id": 0,
  "firstName": "Janusz",
  "lastName": "Nosacz",
  "title": "mgr",
  "email": "j.nosacz@szkola.pl",
  "schoolId": [0],
  "subjects": ["ASTRONOMY"]
}
```

#### **Class**

```javascript
{
  "id": 0,
  "schoolId": 0,
  "name": "1a",
  "profile": "matematyczno-fizyczny",
  "schoolYear": "2026/2027",
  "tutorId": 0,
  "subjects": [
    {
      "subject": "ASTRONOMY",
      "teacherId": 0
    }
  ]
}
```

#### Słowniki

np. `subjects`, nie są tablicami. To obiekty, w których kluczem jest kod, a wartością nazwa:

```javascript
{
  "MATH": "Matematyka",
  "POLISH": "Język polski",
  "ASTRONOMY": "Astronomia"
}
```

## **2. Klasy i uczniowie**

| Metoda i endpoint               | Co przyjmuje                      | Co zwraca                                                 |
| ------------------------------- | --------------------------------- | --------------------------------------------------------- |
| `GET /api/classes/:id`          | `Path: id` - ID klasy (`number`)  | `200`: `{ result: Class }`; `404`: klasa nie istnieje     |
| `GET /api/classes/:id/students` | `Path: id` - ID klasy (`number`)  | `200`: `{ result: Student[] }`; `404`: klasa nie istnieje |
| `GET /api/students/:id`         | `Path: id` - ID ucznia (`number`) | `200`: `{ result: Student }`; `404`: uczeń nie istnieje   |
| `GET /api/students/:id/grades`  | `Path: id` - ID ucznia (`number`) | `200`: `{ result: Grade[] }`; `404`: uczeń nie istnieje   |

### **Przykładowe typy zwracanych obiektów**

#### **Student**

```javascript
{
  "id": 0,
  "firstName": "Jan",
  "lastName": "Kowalski",
  "classId": 0,
  "birthDate": "2010-05-14",
  "contact": {
    "email": "j.kowalski@szkola.pl",
    "parentPhone": "+48 500 600 700"
  }
}
```

#### **Class**

```javascript
{
  "id": 0,
  "schoolId": 0,
  "name": "1a",
  "profile": "matematyczno-fizyczny",
  "schoolYear": "2026/2027",
  "tutorId": 0,
  "subjects": [
    {
      "subject": "ASTRONOMY",
      "teacherId": 0
    }
  ]
}
```

#### **Grade**

```javascript
{
    "id": 0,
    "studentId": 0,
    "assignmentId": 0,
    "value": 3,
    "comment": "Błędy rachunkowe",
    "createdAt": "2026-11-20T08:35:00.000Z",
    "improvements": [
        {
            "value": 4,
            "createdAt": "2026-11-25T10:00:00.000Z",
            "comment": "no comment",
            "weight": 2
        }
    ]
}
```

## **3. Lekcje**

| Metoda i endpoint               | Co przyjmuje                                          | Co zwraca                                                                                                                         |
| ------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/classes/:id/lessons`  | `Path: id` - ID klasy (`number`)                      | `200`: `{ result: Lesson[] }`; `404`: klasa nie istnieje                                                                          |
| `GET /api/lessons/:id`          | `Path: id` - ID lekcji (`number`)                     | `200`: `{ result: Lesson }`; `404`: lekcja nie istnieje                                                                           |
| `POST /api/classes/:id/lessons` | `Path: id` - ID klasy; `Body`: dane nowej lekcji      | `201`: `{ success: true, result: Lesson }`; `400`: nieprawidłowy nauczyciel, przedmiot lub dane lekcji; `404`: klasa nie istnieje |
| `PUT /api/lessons/:id`          | `Path: id` - ID lekcji; `Body`: zmieniane dane lekcji | `200`: `{ success: true, result: Lesson }`; `400`: nieprawidłowe dane; `404`: lekcja nie istnieje                                 |

### **POST - tworzenie lekcji**

Endpoint przyjmuje:

```javascript
{
  "teacherId": 0,
  "subject": "ASTRONOMY",
  "date": "2026-11-20",
  "startTime": "08:00",
  "endTime": "08:45",
  "topic": "Równania liniowe"
}
```

| Pole        | Typ      | Opis                                                    |
| ----------- | -------- | ------------------------------------------------------- |
| `teacherId` | `number` | ID nauczyciela                                          |
| `subject`   | `string` | Kod przedmiotu                                          |
| `date`      | `string` | Data `YYYY-MM-DD`                                       |
| `startTime` | `string` | Godzina rozpoczęcia `HH:mm`                             |
| `endTime`   | `string` | Godzina zakończenia `HH:mm`, późniejsza niż rozpoczęcie |
| `topic`     | `string` | Temat lekcji                                            |

Odpowiedź `201`:

```javascript
{
  "success": true,
  "result": {
    "id": 0,
    "classId": 0,
    "teacherId": 0,
    "subject": "ASTRONOMY",
    "date": "2026-11-20",
    "startTime": "08:00",
    "endTime": "08:45",
    "topic": "Równania liniowe",
    "createdAt": "2026-11-20T07:55:00.000Z"
  }
}
```

### **PUT - aktualizacja lekcji**

W kodzie serwer zachowuje `id`, `classId`, `teacherId` i `createdAt` z istniejącej lekcji. Zmienić można przede wszystkim:

```javascript
{
  "subject": "ASTRONOMY",
  "date": "2026-11-21",
  "startTime": "09:00",
  "endTime": "09:45",
  "topic": "Nowy temat"
}
```

## **5. Sprawdziany i inne formy oceniania (**`assessments`**)**

| Metoda i endpoint                   | Co przyjmuje                                                      | Co zwraca                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET /api/classes/:id/assessments`  | `Path: id` - ID klasy (`number`)                                  | `200`: `{ result: Assessment[] }`; `404`: klasa nie istnieje                                         |
| `POST /api/classes/:id/assessments` | `Path: id` - ID klasy; `Body`: dane sprawdzianu / formy oceniania | `201`: `{ success: true, result: Assessment }`; `400`: nieprawidłowe dane; `404`: klasa nie istnieje |

### **POST - tworzenie sprawdzianu**

```javascript
{
  "title": "Kartkówka - równania liniowe",
  "type": "QUIZ",
  "subject": "ASTRONOMY",
  "weight": 2,
  "description": "Kartkówka z rozwiązywania równań"
}
```

| Pole          | Typ      | Wymagane | Opis                                  |
| ------------- | -------- | -------- | ------------------------------------- |
| `title`       | `string` | Tak      | Nazwa sprawdzianu lub formy oceniania |
| `type`        | `string` | Tak      | Kod typu z `gradeTypes`               |
| `subject`     | `string` | Tak      | Kod przedmiotu z `subjects`           |
| `weight`      | `number` | Tak      | Dodatnia liczba całkowita             |
| `description` | `string` | Nie      | Opis; domyślnie pusty tekst           |

Odpowiedź zawiera utworzony obiekt `Assessment`:

```javascript
{
  "success": true,
  "result": {
    "id": 0,
    "classId": 0,
    "title": "Kartkówka - równania liniowe",
    "type": "QUIZ",
    "subject": "ASTRONOMY",
    "weight": 2,
    "description": "Kartkówka z rozwiązywania równań",
    "createdAt": "2026-11-20T08:30:00.000Z"
  }
}
```

## **6. Zadania (**`assignments`**)**

| Metoda i endpoint                   | Co przyjmuje                                | Co zwraca                                                                                                                              |
| ----------------------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/classes/:id/assignments`  | `Path: id` - ID klasy (`number`)            | `200`: `{ result: Assignment[] }`; `404`: klasa nie istnieje                                                                           |
| `POST /api/classes/:id/assignments` | `Path: id` - ID klasy; `Body`: dane zadania | `201`: `{ success: true, result: Assignment }`; `400`: nieprawidłowe dane; `404`: klasa nie istnieje; `409`: powtórzona nazwa skrócona |

### **POST - tworzenie zadania**

```javascript
{
  "title": "Kartkówka - równania liniowe",
  "subject": "ASTRONOMY",
  "type": "QUIZ",
  "short": "k1",
  "weight": 1,
  "color": "#d22"
}
```

| Pole      | Typ      | Opis                              |
| --------- | -------- | --------------------------------- |
| `title`   | `string` | Pełna nazwa zadania               |
| `subject` | `string` | Kod przedmiotu                    |
| `type`    | `string` | Kod typu z `gradeTypes`           |
| `short`   | `string` | Krótka nazwa zadania              |
| `weight`  | `number` | Dodatnia liczba całkowita         |
| `color`   | `string` | Kolor w formacie HEX, np. `#d22`? |

**Uwaga - korekta formatu:** kod wymaga dokładnie sześciu znaków szesnastkowych po `#`, więc prawidłowy przykład to `#dd2222`, a nie `#d22`.

Odpowiedź `201`:

```javascript
{
  "success": true,
  "result": {
    "id": 0,
    "classId": 0,
    "title": "Kartkówka - równania liniowe",
    "subject": "ASTRONOMY",
    "type": "QUIZ",
    "short": "k1",
    "weight": 1,
    "color": "#dd2222"
  }
}
```

## **7. Oceny (**`grades`**)**

| Metoda i endpoint                  | Co przyjmuje                                                       | Co zwraca                                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `GET /api/assignments/:id/grades`  | `Path: id` - ID zadania (`number`)                                 | `200`: `{ result: Grade[] }`; `404`: zadanie nie istnieje                                                           |
| `POST /api/assignments/:id/grades` | `Path: id` - ID zadania; `Body`: tablica ocen                      | `201`: `{ success: true, result: Grade[] }`; `400`: nieprawidłowa lub powtórzona ocena; `404`: zadanie nie istnieje |
| `PUT /api/grades/:id`              | `Path: id` - ID oceny; `Body`: nowa wartość i opcjonalny komentarz | `200`: `{ success: true, result: Grade }`; `400`: nieprawidłowa wartość; `404`: ocena nie istnieje                  |
| `DELETE /api/grades/:id`           | `Path: id` - ID oceny (`number`)                                   | `200`: `{ success: true }`; `404`: ocena nie istnieje                                                               |

### **POST - dodawanie ocen dla wielu uczniów**

Przyjmuje obiekt zawierający tablicę `grades`:

```javascript
{
  "grades": [
    {
      "studentId": 0,
      "value": 3,
      "comment": "Błędy rachunkowe"
    },
    {
      "studentId": 1,
      "value": 5,
      "comment": ""
    }
  ]
}
```

| Pole                 | Typ      | Wymagane | Opis                                  |
| -------------------- | -------- | -------- | ------------------------------------- |
| `grades`             | `array`  | Tak      | Tablica ocen; nie może być pusta      |
| `grades[].studentId` | `number` | Tak      | ID ucznia należącego do klasy zadania |
| `grades[].value`     | `number` | Tak      | Ocena od `1` do `6`                   |
| `grades[].comment`   | `string` | Nie      | Komentarz; domyślnie pusty tekst      |

Odpowiedź `201`:

```javascript
{
  "success": true,
  "result": [
    {
      "id": 0,
      "studentId": 0,
      "assignmentId": 0,
      "value": 3,
      "comment": "Błędy rachunkowe",
      "createdAt": "2026-11-20T08:35:00.000Z",
      "improvements": []
    },
    {
      "id": 1,
      "studentId": 1,
      "assignmentId": 0,
      "value": 5,
      "comment": "",
      "createdAt": "2026-11-20T08:35:00.000Z",
      "improvements": []
    }
  ]
}
```

### **PUT - aktualizacja oceny**

Przyjmuje:

```javascript
{
  "value": 5,
  "comment": "Poprawiona ocena"
}
```

| Pole      | Typ      | Wymagane | Opis                                                                            |
| --------- | -------- | -------- | ------------------------------------------------------------------------------- |
| `value`   | `number` | Tak      | Nowa ocena od `1` do `6`                                                        |
| `comment` | `string` | Nie      | Nowy komentarz; jeśli nie zostanie przesłany, dotychczasowy pozostaje bez zmian |

Odpowiedź:

```javascript
{
  "success": true,
  "result": {
    "id": 0,
    "studentId": 0,
    "assignmentId": 0,
    "value": 5,
    "comment": "Poprawiona ocena",
    "createdAt": "2026-11-20T08:35:00.000Z",
    "improvements": []
  }
}
```

### **DELETE - usuwanie oceny**

Nie wymaga `Request Body`. Po usunięciu zwraca:

```javascript
{
  "success": true
}
```

## **8. Frekwencja (**`attendance`**)**

| Metoda i endpoint                 | Co przyjmuje                                               | Co zwraca                                                                                             |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GET /api/lessons/:id/attendance` | `Path: id` - ID lekcji (`number`)                          | `200`: `{ result: Attendance }`; `404`: lekcja nie istnieje                                           |
| `PUT /api/lessons/:id/attendance` | `Path: id` - ID lekcji; `Body`: tablica statusów obecności | `200`: `{ success: true, result: Attendance }`; `400`: nieprawidłowe dane; `404`: lekcja nie istnieje |

### **PUT - zapis frekwencji**

```javascript
{
  "statuses": [
    {
      "studentId": 0,
      "status": "PRESENT"
    },
    {
      "studentId": 1,
      "status": "ABSENT"
    },
    {
      "studentId": 2,
      "status": "EXCUSED"
    }
  ]
}
```

| Pole                   | Typ Opis                                 |
| ---------------------- | ---------------------------------------- |
| `statuses`             | `array` Tablica statusów; może być pusta |
| `statuses[].studentId` | `number` ID ucznia z klasy danej lekcji  |
| `statuses[].status`    | `string` Kod statusu obecności           |

Dopuszczalne statusy:

| Kod       | Znaczenie               |
| --------- | ----------------------- |
| `PRESENT` | Obecny (`ob`)           |
| `ABSENT`  | Nieobecny (`nb`)        |
| `EXCUSED` | Usprawiedliwiony (`zw`) |
| `EARLY`   | Zwolniony (`zk`)        |
| `LATE`    | Spóźniony (`sp`)        |

Odpowiedź:

```javascript
{
  "success": true,
  "result": {
    "id": 0,
    "lessonId": 0,
    "statuses": [
      {
        "studentId": 0,
        "status": "PRESENT"
      },
      {
        "studentId": 1,
        "status": "ABSENT"
      }
    ]
  }
}
```

Jeżeli nie ma jeszcze rekordu frekwencji, `GET` zwróci pusty obiekt frekwencji w postaci:

```javascript
{
  "result": {
    "id": null,
    "lessonId": 0,
    "statuses": []
  }
}
```

## **9. Pobieranie pełnych danych klasy dla wybranego przedmiotu**

| Element      | Opis                                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Metoda       | `GET`                                                                                                             |
| Endpoint     | `/api/schools/:schoolId/classes/:classId/subjects/:subject/full`                                                  |
| Przyjmuje    | `schoolId` - ID szkoły (`number`), `classId` - ID klasy (`number`), `subject` - kod przedmiotu (`string`)         |
| Request Body | Brak                                                                                                              |
| Odpowiedź    | `200`: `{ result: FullClassData }`                                                                                |
| Błędy        | `400`: nieprawidłowe ID lub kod przedmiotu; `404`: szkoła, klasa albo przedmiot nie istnieje w podanym kontekście |

### **Struktura odpowiedzi**

| Pole                  | Typ                             | Zawartość                                                                  |
| --------------------- | ------------------------------- | -------------------------------------------------------------------------- |
| `result.school`       | `School`                        | Dane szkoły                                                                |
| `result.class`        | `Class` + dodatkowe pola        | Dane klasy, wychowawca oraz przedmiot z przypisanym nauczycielem           |
| `result.subject`      | `object`                        | Kod przedmiotu, nazwa i nauczyciel                                         |
| `result.teachers`     | `Teacher[]`                     | Nauczyciele przypisani do przedmiotu i prowadzący lekcje z tego przedmiotu |
| `result.students`     | `Student[]` + `grades`          | Uczniowie klasy wraz z ocenami z zadań wybranego przedmiotu                |
| `result.lessons`      | `Lesson[]` + dodatkowe pola     | Lekcje z wybranego przedmiotu, nauczyciel, nazwa przedmiotu i frekwencja   |
| `result.assessments`  | `Assessment[]` + dodatkowe pola | Sprawdziany i inne formy oceniania z wybranego przedmiotu                  |
| `result.assignments`  | `Assignment[]` + dodatkowe pola | Zadania z wybranego przedmiotu                                             |
| `result.dictionaries` | `object`                        | Słowniki przedmiotów, typów ocen i statusów frekwencji                     |

### **Dodatkowe pola w obiektach**

Endpoint rozszerza niektóre obiekty o informacje, których nie ma w ich podstawowej postaci.

| Obiekt                | Dodatkowe pole | Typ                    | Znaczenie                                 |
| --------------------- | -------------- | ---------------------- | ----------------------------------------- |
| `class`               | `tutor`        | `Teacher \|\| null`    | Pełne dane wychowawcy                     |
| `class.subjects[]`    | `name`         | `string`               | Czytelna nazwa przedmiotu                 |
| `class.subjects[]`    | `teacher`      | `Teacher \|\| null`    | Pełne dane nauczyciela przedmiotu         |
| `subject`             | `code`         | `string`               | Kod przedmiotu                            |
| `subject`             | `name`         | `string`               | Nazwa przedmiotu                          |
| `subject`             | `teacher`      | `Teacher \|\| null`    | Nauczyciel przedmiotu                     |
| `students[]`          | `grades`       | `Grade[]`              | Oceny ucznia z zadań wybranego przedmiotu |
| `students[].grades[]` | `assignment`   | `Assignment \|\| null` | Zadanie, którego dotyczy ocena            |
| `lessons[]`           | `subjectName`  | `string`               | Nazwa przedmiotu                          |
| `lessons[]`           | `teacher`      | `Teacher \|\| null`    | Nauczyciel prowadzący lekcję              |
| `lessons[]`           | `attendance`   | `Attendance`           | Frekwencja na lekcji                      |
| `assessments[]`       | `subjectName`  | `string`               | Nazwa przedmiotu                          |
| `assessments[]`       | `typeName`     | `string`               | Czytelna nazwa typu oceniania             |
| `assignments[]`       | `subjectName`  | `string`               | Nazwa przedmiotu                          |
| `assignments[]`       | `typeName`     | `string`               | Czytelna nazwa typu zadania               |

Przykładowy fragment odpowiedzi:

```javascript
{
  "result": {
    "subject": {
      "code": "ASTRONOMY",
      "name": "Astronomia",
      "teacher": {
        "id": 0,
        "firstName": "Janusz",
        "lastName": "Nosacz",
        "title": "mgr"
      }
    },
    "students": [
      {
        "id": 0,
        "firstName": "Jan",
        "lastName": "Kowalski",
        "classId": 0,
        "grades": [
          {
            "id": 0,
            "studentId": 0,
            "assignmentId": 0,
            "value": 3,
            "comment": "Błędy rachunkowe",
            "createdAt": "2026-11-20T08:35:00.000Z",
            "improvements": [],
            "assignment": {
              "id": 0,
              "classId": 0,
              "title": "Kartkówka - równania liniowe",
              "subject": "ASTRONOMY",
              "type": "QUIZ",
              "short": "k1",
              "weight": 1,
              "color": "#dd2222",
              "subjectName": "Astronomia",
              "typeName": "Kartkówka"
            }
          }
        ]
      }
    ]
  }
}
```
