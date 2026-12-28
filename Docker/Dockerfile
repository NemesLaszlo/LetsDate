# syntax=docker/dockerfile:1.20

# How LetsDate becomes a container image. An image is a folder with a program and everything the program needs. A container is that program
# while it runs.
#
# Nothing has to be installed except Docker: every tool below comes in an image of its own. Easiest with run.sh or run.ps1 in this folder.
# By hand, from the folder above this one:
#   docker build -f Docker/Dockerfile -t letsdate .
#
# There are three parts, each beginning with FROM. The first two build the pages and the server. Only the third one becomes the image, and it
# takes nothing from the others but their results, so no compiler and no source code ends up in it.
#
# Docker keeps the result of every step and repeats a step only when its files have changed. That is why the lists of packages are copied
# before the code: after a change in the code, the packages are still there.
#
# Each image is named with its exact version and its digest, the checksum after the @. So everybody builds from the same files, today and in
# a year. It also means that security fixes come only when a newer version is written here:
#   https://mcr.microsoft.com/artifact/mar/dotnet/aspnet/tags and https://hub.docker.com/_/node/tags
#   docker buildx imagetools inspect <image>:<tag>    shows the digest


# 1. THE PAGES (Angular)
FROM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS frontend
WORKDIR /src/Frontend

# The packages, exactly as the lock file names them. The folder behind "target" keeps the downloads for the next build.
COPY Frontend/package.json Frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# The code, and from it the files for the browser in dist/.
COPY Frontend/ ./
RUN npm run build


# 2. THE SERVER (ASP.NET Core)
FROM mcr.microsoft.com/dotnet/sdk:10.0.405-alpine3.25@sha256:13358777d2b00b97ba6b357a97a16907f57a87c36755c8acc78870a0a12f367c AS backend
WORKDIR /src/Backend

# The project files alone, each in its folder. They say which packages are needed.
COPY --parents Backend/global.json Backend/**/*.csproj Backend/**/Directory.*.props Backend/**/Directory.*.targets /src/

# Two libraries come from repositories of their own (git submodules). A plain "git clone" leaves their folders empty, and the compiler would
# only report hundreds of missing names.
RUN for library in CommonLibraries Cloud.File.Storage.Manager; do \
        if [ -z "$(find "submodules/$library" -name '*.csproj' 2>/dev/null)" ]; then \
            echo "Backend/submodules/$library is empty. Run this in the folder of LetsDate, then build again:"; \
            echo "    git submodule update --init"; \
            exit 1; \
        fi; \
    done

# The packages, only the variants for this kind of Linux and processor. "locked": two builds at once would unpack into the same folder, so one
# waits for the other.
RUN --mount=type=cache,target=/root/.nuget/packages,sharing=locked \
    dotnet restore LetsDate --use-current-runtime

# The code, and from it the finished application in /publish. This step checks the packages again (no --no-restore): Docker may have cleaned
# their folder since the step above.
COPY Backend/ ./
RUN --mount=type=cache,target=/root/.nuget/packages,sharing=locked \
    dotnet publish LetsDate --configuration Release --use-current-runtime --no-self-contained --output /publish -p:UseAppHost=false

# In a container, one folder holds everything that has to survive an update: data/. So the three relative paths of the settings begin with it.
# The build stops when one of them is not there any more.
RUN set -e; for path in "Data Source=|database.db" "RootPath\": \"|FileStorage" "path\": \"|Logs/log-.txt"; do \
        before="${path%|*}"; after="${path#*|}"; \
        grep -q "$before$after\"" /publish/appsettings.json || { echo "appsettings.json has no $before$after"; exit 1; }; \
        sed -i "s#$before$after\"#${before}data/$after\"#" /publish/appsettings.json; \
    done


# 3. THE IMAGE
# Alpine is a small Linux. "extra" adds the rules for languages and time zones, which sorting, dates and SQL Server need.
FROM mcr.microsoft.com/dotnet/aspnet:10.0.16-alpine3.25-extra@sha256:44ee062b7ff756a70e1f7afd2320bb9239706662595e6eea8416b8c5b12a9dfa
WORKDIR /app

# The only two folders into which the application writes. They belong to the user "app", which the image of Microsoft brings along as number
# $APP_UID (1654). Everything else belongs to root, so the application cannot change its own program.
#   /app/data      the database, the files of the members and the logs. Mount a volume here, otherwise they are gone with the container.
#   /tmp/letsdate  temporary files, such as an upload on its way. May be empty after every start.
RUN mkdir -p data /tmp/letsdate && chown $APP_UID:$APP_UID data /tmp/letsdate

# Settings of the application, written as environment variables. They come before appsettings.json. HttpSettings__Urls__0 is the first entry
# of HttpSettings:Urls: port 8080 on all addresses, because "localhost" inside a container cannot be reached from outside.
# ASPNETCORE_TEMP is for uploads, TMPDIR for everything else, such as SQLite when it sorts a lot.
ENV HttpSettings__Urls__0=http://+:8080 \
    ASPNETCORE_TEMP=/tmp/letsdate \
    TMPDIR=/tmp/letsdate

COPY --from=backend /publish ./
# The server looks for the pages in this folder.
COPY --from=frontend /src/Frontend/dist/lets-date/browser ./wwwroot/Frontend

# Not root. As a number, because Kubernetes can only check that a number is not root.
USER $APP_UID

# A note for people and tools. It opens nothing: "docker run -p" or "ports" in a compose file do that.
EXPOSE 8080

# Docker asks this address and shows the answer as "healthy" or "unhealthy". Every second during the start, then every 30 seconds.
# "-Y off": not through a proxy that may be set for requests to other servers.
HEALTHCHECK --start-period=60s --start-interval=1s --interval=30s --timeout=5s --retries=3 \
    CMD wget -Y off -q -O /dev/null http://127.0.0.1:8080/health/ready

# In this form, without a shell around it, the application itself gets the signal of "docker stop" and can end its work.
ENTRYPOINT ["dotnet", "LetsDate.dll"]
