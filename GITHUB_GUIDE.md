# How to Connect This Project to GitHub

This guide provides the step-by-step commands to upload your project code to a new repository on your GitHub account.

You will need to run these commands in a terminal or command prompt on your local computer.

## Prerequisites

1.  **Git Installed:** Make sure you have Git installed. You can check by opening a terminal and typing `git --version`. If it's not installed, you can download it from [git-scm.com](https://git-scm.com/).
2.  **GitHub Account:** You need a free account on [GitHub.com](https://github.com/).

---

## Step 1: Initialize the Project as a Git Repository

Navigate to your project's root folder in your terminal and run these commands one by one.

1.  **Initialize a new Git repository:** This command creates a hidden `.git` folder in your project, which tracks all your changes. The `-b main` part sets the default branch name to `main`.
    ```bash
    git init -b main
    ```

2.  **Add all files to staging:** This command tells Git you want to include all the current files in your first "snapshot" (commit).
    ```bash
    git add .
    ```

3.  **Create your first commit:** This saves the "snapshot" of your files to Git's history with a descriptive message.
    ```bash
    git commit -m "Initial commit of SkyBill Pro project"
    ```

---

## Step 2: Create an Empty Repository on GitHub

Now, you need a place on GitHub to store your code.

1.  Log in to your account on [GitHub.com](https://github.com).
2.  Click the **`+`** icon in the top-right corner of the page and select **"New repository"**.
3.  **Name your repository** (e.g., `skybill-pro-app`).
4.  You can leave the description blank or add one if you like.
5.  Choose whether the repository should be **Public** (visible to anyone) or **Private** (visible only to you and people you invite).
6.  **VERY IMPORTANT:** **Do not** initialize the repository with a README, .gitignore, or license file. Your project already has these, and checking these boxes will cause errors in the next step.
7.  Click the **"Create repository"** button.

---

## Step 3: Link Your Local Project to GitHub and Push

After creating the repository, GitHub will show you a page with some commands. We only need two of them from the section titled **"…or push an existing repository from the command line"**.

1.  **Link your local repository to the one on GitHub:** Copy the command from the GitHub page and paste it into your terminal. It will look like this (but with your username and repository name):
    ```bash
    git remote add origin https://github.com/YourUsername/YourRepositoryName.git
    ```
    This command tells your local Git where the "origin" (your GitHub repo) is.

2.  **Push your code to GitHub:** This command uploads your `main` branch with all your committed files to GitHub.
    ```bash
    git push -u origin main
    ```

That's it! Your code is now safely stored on GitHub. If you refresh the GitHub page, you will see all of your project files.