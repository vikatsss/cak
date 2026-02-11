# Dokumentacja API (Candy Cafe - Secure Version)

Gra posiada własną bazę danych (SQLite) z systemem zabezpieczonych, jednorazowych kuponów przypisanych do numeru telefonu.

## 1. Baza Danych
*   **Typ**: SQLite
*   **Plik lokalny**: `server/coupons.db`
*   **Struktura tabeli `coupons`**:
    *   `code` (TEXT PRIMARY KEY) - Unikalny kod kuponu.
    *   `status` (TEXT) - `ACTIVE` lub `USED`.
    *   `phone` (TEXT) - Numer telefonu przypisany do kuponu.
    *   `created_at` (DATETIME) - Data wygenerowania.
    *   `expires_at` (DATETIME) - Data wygaśnięcia (48h od stworzenia).

## 2. API: Pobieranie Kodu (Wewnątrz Gry)
Gra wywołuje ten endpoint po zdobyciu 20 pkt.
*   **Endpoint**: `/api/win`
*   **Metoda**: `POST`
*   **Body**: `{ "phone": "123456789" }`

## 3. API: Realizacja Kuponu (Dla Panelu/Strony)
Służy do weryfikacji i "skasowania" kuponu przez obsługę kawiarni.

*   **Endpoint**: `/api/redeem`
*   **Metoda**: `POST`
*   **Nagłówki (Headers)**:
    *   `Content-Type: application/json`
    *   `X-Admin-Password: CANDY_BOSS`
*   **Treść (Body)**:
    ```json
    { "code": "CANDY-XB123" }
    ```

### Odpowiedzi API:
*   **Sukces**: Kod jest ważny i do tej pory nieużyty.
    ```json
    { "success": true, "message": "Kod poprawny! (Przypisany do: 123456789). Rabat przyznany." }
    ```
*   **Błąd (Zużyty)**: Kod był już raz zrealizowany.
    ```json
    { "success": false, "message": "Kod został już wykorzystany!" }
    ```
*   **Błąd (Wygasł)**: Minęło więcej niż 48h od wygenerowania.
    ```json
    { "success": false, "message": "Kod wygasł! (Minęły 48h)" }
    ```

## 4. Integracja Iframe (Komunikacja ze stroną)
Gra komunikuje się ze stroną-matką przez standard `postMessage`:
*   **Wynik**: `window.parent.postMessage({ type: 'GAME_SCORE', score: 20 }, '*')`
*   **Zamknięcie**: `window.parent.postMessage({ type: 'GAME_CLOSE' }, '*')`
