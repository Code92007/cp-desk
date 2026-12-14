#include <bits/stdc++.h>
using namespace std;

int main() {
    int w;
    cin >> w;
    bool canSplit = w >= 4 && w % 2 == 0;
    cout << (canSplit ? "YES" : "NO") << '\n';
    return 0;
}
