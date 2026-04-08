# Trie-Visualizer
I recently worked on a project to deeply understand how Tries work beyond just theory — so I built an interactive Trie Visualizer.
🔍 What it does:
• Insert words (and even number strings) into a Trie
• Visualize how prefixes are shared
• Highlight end-of-word nodes clearly
• Perform operations like search, delete, and traversal

💡 Key learnings:
• Tries store data character-by-character, not as whole values
• Prefix sharing drastically reduces redundancy
• Time complexity depends on word length (O(w)), not dataset size
• Handling mixed inputs (like numbers + strings) requires consistent representation

⚙️ Challenges I faced:
• Designing a clean and readable tree layout
• Managing dynamic node positioning
• Handling edge cases like overlapping prefixes and deletions
